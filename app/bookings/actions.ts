"use server";

import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { sendBookingConfirmationEmail, sendWaitlistAvailabilityEmail } from "@/lib/email";
import { formatPrice } from "@/lib/events";
import Event from "@/models/Event";
import Booking from "@/models/Booking";
import WaitlistEntry from "@/models/WaitlistEntry";
import { refundCapturedBooking } from "@/lib/payments";

export type BookingActionState = { error?: string; refundPending?: boolean };
class BookingRuleError extends Error {}

export async function bookTicketsAction(_previous: BookingActionState, formData: FormData): Promise<BookingActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const eventId = String(formData.get("eventId") ?? "");
  const rawTickets = formData.get("tickets");
  const tickets = rawTickets === null || rawTickets === "" ? Number.NaN : Number(rawTickets);
  if (!/^[a-f\d]{24}$/i.test(eventId)) return { error: "This event is unavailable." };
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > 8) return { error: "Choose between 1 and 8 tickets." };

  await connectToDatabase();
  const session = await mongoose.startSession();
  const result: { bookingId: string; confirmation?: { eventTitle: string; eventDate: Date; location: string; totalPrice: number; bookingCode: string } } = { bookingId: "" };
  try {
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        { _id: eventId, date: { $gt: new Date() }, availableSeats: { $gte: tickets } },
        { $inc: { availableSeats: -tickets } },
        { new: true, session },
      );
      if (!event) {
        const exists = await Event.exists({ _id: eventId }).session(session);
        if (!exists) throw new BookingRuleError("This event is no longer available.");
        const current = await Event.findById(eventId).session(session).select("date availableSeats");
        if (!current || current.date <= new Date()) throw new BookingRuleError("Ticket sales for this event have closed.");
        throw new BookingRuleError(`Only ${current.availableSeats} tickets are available right now.`);
      }
      if (event.price > 0) throw new BookingRuleError("Paid tickets must be completed through online checkout.");
      const bookingCode = randomBytes(6).toString("hex").toUpperCase();
      const [booking] = await Booking.create([{
        eventId: event._id, userId: user.id, tickets, totalPrice: event.price * tickets,
        bookingCode, status: "confirmed",
      }], { session });
      await WaitlistEntry.updateOne({ eventId: event._id, userId: user.id, status: "waiting" }, { $set: { status: "left" } }, { session });
      result.bookingId = String(booking._id);
      result.confirmation = { eventTitle: event.title, eventDate: event.date, location: event.location, totalPrice: booking.totalPrice, bookingCode };
    });
  } catch (error) {
    if (error instanceof BookingRuleError) return { error: error.message };
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return { error: "Please try booking again." };
    throw error;
  } finally {
    await session.endSession();
  }

  if (result.confirmation) {
    try {
      await sendBookingConfirmationEmail({
        to: user.email, name: user.name, eventTitle: result.confirmation.eventTitle,
        eventDate: result.confirmation.eventDate.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }),
        location: result.confirmation.location, tickets, totalPrice: formatPrice(result.confirmation.totalPrice), bookingCode: result.confirmation.bookingCode,
      });
    } catch {
      console.error("Booking confirmation email could not be delivered.");
    }
  }
  revalidatePath("/profile"); revalidatePath("/events"); revalidatePath(`/events/${eventId}`); revalidatePath("/admin/events");
  redirect(`/bookings/${result.bookingId}`);
}

export async function cancelBookingAction(_previous: BookingActionState, formData: FormData): Promise<BookingActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(bookingId)) return { error: "That booking could not be found." };

  await connectToDatabase();
  const session = await mongoose.startSession();
  let reopenedEventId = "";
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findOne({ _id: bookingId, userId: user.id }).session(session);
      if (!booking) throw new BookingRuleError("This booking is already cancelled or could not be found.");
      if (booking.status === "cancelled") {
        if (booking.refundStatus === "pending" && booking.paymentId) return;
        throw new BookingRuleError("This booking has already been cancelled.");
      }
      const event = await Event.findById(booking.eventId).session(session);
      if (!event) throw new BookingRuleError("The event for this booking could not be found.");
      const cancellationDeadline = event.date.getTime() - (event.cancellationCutoffHours ?? 24) * 60 * 60 * 1000;
      if (Date.now() >= cancellationDeadline) throw new BookingRuleError("The cancellation window for this event has closed.");
      booking.status = "cancelled";
      if (booking.paymentId) booking.refundStatus = "pending";
      await booking.save({ session });
      const result = await Event.updateOne({ _id: event._id }, { $inc: { availableSeats: booking.tickets } }, { session });
      if (result.matchedCount !== 1) throw new BookingRuleError("The event for this booking could not be found.");
      reopenedEventId = String(event._id);
    });
  } catch (error) {
    if (error instanceof BookingRuleError) return { error: error.message };
    throw error;
  } finally {
    await session.endSession();
  }

  let refundFailed = false;
  const refundBooking = await Booking.findOne({ _id: bookingId, userId: user.id, status: "cancelled", refundStatus: "pending" }).select("paymentId totalPrice").lean();
  if (refundBooking?.paymentId) {
    try {
      await refundCapturedBooking(refundBooking.paymentId, Math.round(refundBooking.totalPrice * 100), bookingId);
      await Booking.updateOne({ _id: bookingId, userId: user.id, status: "cancelled", refundStatus: "pending" }, { $set: { refundStatus: "submitted" } });
    } catch (error) {
      refundFailed = true;
      console.error("Booking refund needs reconciliation.", error instanceof Error ? error.message : "Unknown refund error.");
    }
  }

  if (reopenedEventId) {
    try {
      const event = await Event.findById(reopenedEventId).select("title date location availableSeats").lean();
      if (event && event.availableSeats > 0) {
        const entry = await WaitlistEntry.findOne({ eventId: reopenedEventId, status: "waiting", tickets: { $lte: event.availableSeats }, notifiedAt: { $exists: false } })
          .sort({ createdAt: 1 }).populate("userId", "name email").lean();
        const attendee = entry?.userId as unknown as { name?: string; email?: string } | null;
        if (entry && attendee?.email) {
          const sent = await sendWaitlistAvailabilityEmail({
            to: attendee.email, name: attendee.name ?? "there", eventTitle: event.title,
            eventDate: event.date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }),
            location: event.location, eventId: reopenedEventId, availableSeats: event.availableSeats,
          });
          if (sent) await WaitlistEntry.updateOne({ _id: entry._id, notifiedAt: { $exists: false } }, { $set: { notifiedAt: new Date() } });
        }
      }
    } catch {
      console.error("Waitlist availability email could not be delivered.");
    }
  }

  revalidatePath("/profile"); revalidatePath(`/bookings/${bookingId}`); revalidatePath("/events"); revalidatePath("/admin/events"); revalidatePath(`/admin/events/${reopenedEventId}/bookings`);
  if (refundFailed) return { error: "The booking is cancelled and the tickets are released, but the refund is still pending. Try again here shortly.", refundPending: true };
  redirect(`/bookings/${bookingId}`);
}
