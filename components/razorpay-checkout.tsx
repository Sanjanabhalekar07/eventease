"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPrice } from "@/lib/events";

type CheckoutResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type CheckoutOptions = {
  key: string; amount: number; currency: string; name: string; description: string; order_id: string;
  prefill: { name: string; email: string };
  handler: (response: CheckoutResponse) => void;
  modal: { ondismiss: () => void };
  theme: { color: string };
};

declare global {
  interface Window { Razorpay?: new (options: CheckoutOptions) => { open: () => void } }
}

export function RazorpayCheckout({ eventId, price, seats, keyId }: { eventId: string; price: number; seats: number; keyId: string }) {
  const router = useRouter();
  const [tickets, setTickets] = useState(1);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setPending(true);
    setError("");
    try {
      const orderResponse = await fetch("/api/payments/order", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, tickets }),
      });
      const order = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(order.error ?? "Could not start checkout.");
      if (!window.Razorpay) throw new Error("Payment checkout is still loading. Try again shortly.");
      const checkout = new window.Razorpay({
        key: keyId, amount: order.amount, currency: order.currency, name: "Eventease",
        description: order.eventTitle, order_id: order.orderId,
        prefill: { name: order.name, email: order.email }, theme: { color: "#ef653f" },
        modal: { ondismiss: () => setPending(false) },
        handler: async (response) => {
          setConfirming(true);
          try {
            const verifyResponse = await fetch("/api/payments/verify", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verified = await verifyResponse.json();
            if (!verifyResponse.ok || !verified.bookingUrl) throw new Error(verified.error ?? "Payment is being confirmed. Refresh your profile shortly.");
            router.push(verified.bookingUrl);
            router.refresh();
          } catch (verificationError) {
            setError(verificationError instanceof Error ? verificationError.message : "Payment is being confirmed. Refresh your profile shortly.");
            setPending(false);
          } finally {
            setConfirming(false);
          }
        },
      });
      checkout.open();
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Could not start checkout.");
      setPending(false);
    }
  }

  return <div className="payment-checkout">
    <Script id="razorpay-checkout" src="https://checkout.razorpay.com/v1/checkout.js" onReady={() => setReady(true)} onError={() => setError("Could not load the payment checkout.")} />
    <label>Tickets<select value={tickets} onChange={(event) => setTickets(Number(event.target.value))} disabled={pending}>{Array.from({ length: Math.min(8, seats) }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? "ticket" : "tickets"}</option>)}</select></label>
    <div><span className="panel-label">TOTAL</span><strong>{formatPrice(price * tickets)}</strong></div>
    <button className="button button-dark" type="button" onClick={startCheckout} disabled={!ready || pending}>{confirming ? "Confirming payment..." : !ready ? "Loading checkout..." : pending ? "Checkout in progress..." : "Pay and book"}</button>
    <small>Secure payment powered by Razorpay. Tickets are confirmed after payment verification.</small>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
