import "server-only";

import mongoose from "mongoose";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { formatPrice } from "@/lib/events";
import { connectToDatabase } from "@/lib/db";
import Event from "@/models/Event";
import Booking from "@/models/Booking";
import PaymentOrder from "@/models/PaymentOrder";
import WaitlistEntry from "@/models/WaitlistEntry";
import User from "@/models/User";

export function razorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

export function razorpayAuthorization(keyId: string, keySecret: string) {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export function checkoutSignatureIsValid(orderId: string, paymentId: string, supplied: string, secret: string) {
  if (!/^[a-f\d]{64}$/i.test(supplied)) return false;
  const expected = Buffer.from(createSignature(`${orderId}|${paymentId}`, secret), "hex");
  const actual = Buffer.from(supplied, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function webhookSignatureIsValid(body: string, supplied: string, secret: string) {
  if (!/^[a-f\d]{64}$/i.test(supplied)) return false;
  const expected = Buffer.from(createSignature(body, secret), "hex");
  const actual = Buffer.from(supplied, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function createSignature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

class SeatsUnavailableError extends Error {}

async function refundPayment(paymentId: string, amountPaise: number, idempotencyKey: string, reason: string, authorization: string) {
  const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
      "X-Refund-Idempotency": idempotencyKey,
    },
    body: JSON.stringify({ amount: amountPaise, notes: { reason } }),
  });
  if (!response.ok) throw new Error(`Razorpay refund returned ${response.status}.`);
}

export async function refundCapturedBooking(paymentId: string, amountPaise: number, bookingId: string) {
  const credentials = razorpayCredentials();
  if (!credentials) throw new Error("Payment refunds are not configured.");
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) throw new Error("The booking refund amount is invalid.");
  await refundPayment(
    paymentId,
    amountPaise,
    `eventease-cancel-${bookingId}`,
    "Customer cancelled event booking",
    razorpayAuthorization(credentials.keyId, credentials.keySecret),
  );
}

export async function finalizeCapturedPayment(orderId: string, paymentId: string) {
  const credentials = razorpayCredentials();
  if (!credentials) throw new Error("Razorpay is not configured.");
  await connectToDatabase();
  const session = await mongoose.startSession();
  let bookingId = "";
  let shouldRefund = false;
  let alreadyRefunded = false;
  let amountPaise = 0;
  let createdNow = false;

  try {
    await session.withTransaction(async () => {
      const intent = await PaymentOrder.findOne({ razorpayOrderId: orderId }).session(session);
      if (!intent) throw new Error("Payment order not found.");
      if (intent.status === "completed") {
        if (intent.paymentId !== paymentId || !intent.bookingId) throw new Error("Payment order was already completed with different payment details.");
        bookingId = String(intent.bookingId);
        return;
      }
      if (intent.status === "refunded") {
        shouldRefund = true;
        alreadyRefunded = true;
        amountPaise = intent.amountPaise;
        return;
      }
      if (intent.status === "refund_pending") {
        shouldRefund = true;
        amountPaise = intent.amountPaise;
        return;
      }
      if (intent.status !== "pending") throw new Error("Payment order is no longer pending.");
      amountPaise = intent.amountPaise;

      const event = await Event.findOneAndUpdate(
        { _id: intent.eventId, date: { $gt: new Date() }, availableSeats: { $gte: intent.tickets } },
        { $inc: { availableSeats: -intent.tickets } },
        { new: true, session },
      );
      if (!event) throw new SeatsUnavailableError("The event has sold out or ticket sales have closed.");

      const [booking] = await Booking.create([{
        eventId: event._id, userId: intent.userId, tickets: intent.tickets,
        totalPrice: intent.amountPaise / 100, bookingCode: randomBytes(6).toString("hex").toUpperCase(),
        paymentId, status: "confirmed",
      }], { session });
      await PaymentOrder.updateOne({ _id: intent._id, status: "pending" }, { $set: { status: "completed", paymentId, bookingId: booking._id } }, { session });
      await WaitlistEntry.updateOne(
        { eventId: event._id, userId: intent.userId, status: "waiting" },
        { $set: { status: "left" } },
        { session },
      );
      bookingId = String(booking._id);
      createdNow = true;
    });
  } catch (error) {
    if (!(error instanceof SeatsUnavailableError)) throw error;
    shouldRefund = true;
  } finally {
    await session.endSession();
  }

  if (shouldRefund) {
    if (alreadyRefunded) return { refunded: true as const };
    await PaymentOrder.updateOne({ razorpayOrderId: orderId, status: "pending" }, { $set: { status: "refund_pending", paymentId } });
    try {
      await refundPayment(paymentId, amountPaise, `eventease-${orderId}`, "Event tickets were no longer available", razorpayAuthorization(credentials.keyId, credentials.keySecret));
      await PaymentOrder.updateOne({ razorpayOrderId: orderId, status: "refund_pending" }, { $set: { status: "refunded" } });
    } catch (error) {
      console.error("Razorpay refund needs reconciliation.", error instanceof Error ? error.message : "Unknown refund error.");
      return { refunded: false as const };
    }
    return { refunded: true as const };
  }

  if (createdNow) {
    try {
      const booking = await Booking.findById(bookingId).populate("eventId", "title date location").lean();
      const user = booking ? await User.findById(booking.userId).select("name email").lean() : null;
      const event = booking?.eventId as unknown as { title: string; date: Date; location: string } | null;
      if (booking && user && event) await sendBookingConfirmationEmail({
        to: user.email, name: user.name, eventTitle: event.title,
        eventDate: event.date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }),
        location: event.location, tickets: booking.tickets, totalPrice: formatPrice(booking.totalPrice), bookingCode: booking.bookingCode,
      });
    } catch {
      console.error("Payment booking confirmation email could not be delivered.");
    }
  }

  return { refunded: false as const, bookingId, created: createdNow };
}
