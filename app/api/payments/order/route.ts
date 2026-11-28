import { randomBytes } from "node:crypto";
import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { razorpayAuthorization, razorpayCredentials } from "@/lib/payments";
import Event from "@/models/Event";
import PaymentOrder from "@/models/PaymentOrder";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in before checkout." }, { status: 401 });
  const credentials = razorpayCredentials();
  if (!credentials) return Response.json({ error: "Online payments are not configured." }, { status: 503 });

  let body: { eventId?: unknown; tickets?: unknown };
  try { body = await request.json(); }
  catch { return Response.json({ error: "Choose a valid event and ticket count." }, { status: 400 }); }
  const eventId = typeof body.eventId === "string" ? body.eventId : "";
  const tickets = Number(body.tickets);
  if (!/^[a-f\d]{24}$/i.test(eventId)) return Response.json({ error: "This event is unavailable." }, { status: 400 });
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > 8) return Response.json({ error: "Choose between 1 and 8 tickets." }, { status: 400 });

  await connectToDatabase();
  const event = await Event.findOne({ _id: eventId, date: { $gt: new Date() }, availableSeats: { $gte: tickets } }).select("title price").lean();
  if (!event) return Response.json({ error: "Those tickets are no longer available." }, { status: 409 });
  const amountPaise = event.price * tickets * 100;
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) return Response.json({ error: "This event cannot be paid for online." }, { status: 400 });

  let razorpayOrder: { id?: string; amount?: number; currency?: string };
  try {
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: razorpayAuthorization(credentials.keyId, credentials.keySecret), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: `ee_${randomBytes(8).toString("hex")}`, notes: { eventId, userId: user.id, tickets: String(tickets) } }),
    });
    if (!response.ok) return Response.json({ error: "Could not start checkout. Please try again." }, { status: 502 });
    razorpayOrder = await response.json();
  } catch {
    return Response.json({ error: "Payment service is temporarily unavailable." }, { status: 502 });
  }
  if (!razorpayOrder.id || razorpayOrder.amount !== amountPaise || razorpayOrder.currency !== "INR") {
    return Response.json({ error: "Payment service returned an invalid order." }, { status: 502 });
  }

  await PaymentOrder.create({ razorpayOrderId: razorpayOrder.id, userId: user.id, eventId, tickets, amountPaise, status: "pending" });
  return Response.json({ orderId: razorpayOrder.id, amount: amountPaise, currency: "INR", keyId: credentials.keyId, name: user.name, email: user.email, eventTitle: event.title }, { headers: { "Cache-Control": "private, no-store" } });
}
