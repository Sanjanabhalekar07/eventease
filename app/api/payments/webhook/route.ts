import { finalizeCapturedPayment, webhookSignatureIsValid } from "@/lib/payments";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!secret) return new Response("Webhook is not configured.", { status: 503 });
  const body = await request.text();
  if (!webhookSignatureIsValid(body, signature, secret)) return new Response("Invalid signature.", { status: 400 });

  let payload: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string; captured?: boolean } } } };
  try { payload = JSON.parse(body); }
  catch { return new Response("Invalid payload.", { status: 400 }); }
  if (payload.event !== "payment.captured") return Response.json({ received: true });
  const payment = payload.payload?.payment?.entity;
  if (!payment?.id || !payment.order_id || payment.status !== "captured" || !payment.captured) return new Response("Invalid captured payment event.", { status: 400 });
  try {
    const result = await finalizeCapturedPayment(payment.order_id, payment.id);
    if (!result.bookingId && !result.refunded) return new Response("Payment reconciliation is pending.", { status: 500 });
    return Response.json({ received: true });
  } catch {
    return new Response("Payment reconciliation failed.", { status: 500 });
  }
}
