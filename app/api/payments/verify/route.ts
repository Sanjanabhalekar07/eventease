import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { checkoutSignatureIsValid, finalizeCapturedPayment, razorpayAuthorization, razorpayCredentials } from "@/lib/payments";
import PaymentOrder from "@/models/PaymentOrder";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in again to confirm this payment." }, { status: 401 });
  const credentials = razorpayCredentials();
  if (!credentials) return Response.json({ error: "Online payments are not configured." }, { status: 503 });

  let body: { razorpay_order_id?: unknown; razorpay_payment_id?: unknown; razorpay_signature?: unknown };
  try { body = await request.json(); }
  catch { return Response.json({ error: "Payment confirmation was invalid." }, { status: 400 }); }
  const orderId = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id : "";
  const paymentId = typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
  const signature = typeof body.razorpay_signature === "string" ? body.razorpay_signature : "";
  if (!/^order_[a-zA-Z\d]+$/.test(orderId) || !/^pay_[a-zA-Z\d]+$/.test(paymentId)) return Response.json({ error: "Payment confirmation was invalid." }, { status: 400 });

  await connectToDatabase();
  const intent = await PaymentOrder.findOne({ razorpayOrderId: orderId, userId: user.id }).lean();
  if (!intent || !checkoutSignatureIsValid(orderId, paymentId, signature, credentials.keySecret)) return Response.json({ error: "Payment could not be verified." }, { status: 400 });
  if (intent.status === "completed" && intent.paymentId === paymentId && intent.bookingId) return Response.json({ bookingUrl: `/bookings/${intent.bookingId}` });
  if (intent.status !== "pending") return Response.json({ error: "This payment order can no longer be completed." }, { status: 409 });

  const authorization = razorpayAuthorization(credentials.keyId, credentials.keySecret);
  try {
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, { cache: "no-store", headers: { Authorization: authorization, "Cache-Control": "no-store" } });
    if (!paymentResponse.ok) return Response.json({ error: "Could not confirm payment status." }, { status: 502 });
    let payment = await paymentResponse.json() as { order_id?: string; amount?: number; currency?: string; status?: string; captured?: boolean };
    if (payment.order_id !== orderId || payment.amount !== intent.amountPaise || payment.currency !== "INR") return Response.json({ error: "Payment details did not match the order." }, { status: 400 });
    if (!payment.captured && payment.status === "authorized") {
      const captureResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`, {
        method: "POST", headers: { Authorization: authorization, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: intent.amountPaise, currency: "INR" }),
      });
      if (!captureResponse.ok) return Response.json({ error: "Payment authorization succeeded, but capture is still processing. Please refresh your profile shortly." }, { status: 202 });
      payment = await captureResponse.json();
    }
    if (!payment.captured || payment.status !== "captured") return Response.json({ error: "Payment has not been captured yet." }, { status: 409 });
  } catch {
    return Response.json({ error: "Payment status could not be confirmed. Please try again." }, { status: 502 });
  }

  try {
    const result = await finalizeCapturedPayment(orderId, paymentId);
    if (result.refunded) return Response.json({ error: "The event sold out before payment completed. A refund has been issued." }, { status: 409 });
    if (!result.bookingId) return Response.json({ error: "Payment is being reconciled. Please refresh your profile shortly." }, { status: 202 });
    revalidatePath("/profile"); revalidatePath("/events"); revalidatePath(`/events/${intent.eventId}`); revalidatePath("/admin/events");
    return Response.json({ bookingUrl: `/bookings/${result.bookingId}` });
  } catch {
    return Response.json({ error: "Payment was received but booking confirmation is being reconciled. Please contact the organizer if this persists." }, { status: 202 });
  }
}
