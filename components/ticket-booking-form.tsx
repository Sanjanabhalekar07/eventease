"use client";

import Link from "next/link";
import { useActionState } from "react";
import { bookTicketsAction, type BookingActionState } from "@/app/bookings/actions";
import { WaitlistForm } from "@/components/waitlist-form";
import { RazorpayCheckout } from "@/components/razorpay-checkout";
import type { EventItem } from "@/lib/events";
import { formatPrice } from "@/lib/events";

const initialState: BookingActionState = {};

export function TicketBookingForm({ event, signedIn, alreadyWaiting = false, availabilityNotified = false, razorpayKeyId = "" }: { event: EventItem; signedIn: boolean; alreadyWaiting?: boolean; availabilityNotified?: boolean; razorpayKeyId?: string }) {
  const [state, formAction, pending] = useActionState(bookTicketsAction, initialState);
  const seats = event.availableSeats ?? 8;
  if (seats < 1) return signedIn ? <WaitlistForm eventId={event.id} alreadyWaiting={alreadyWaiting} availabilityNotified={availabilityNotified} /> : <div className="booking-panel"><div><span className="panel-label">TICKETS</span><strong>Sold out</strong><small>Sign in to join the waitlist.</small></div><Link className="button button-dark" href="/auth/login">Log in to join</Link></div>;
  if (!signedIn) return <div className="booking-panel"><div><span className="panel-label">TICKETS FROM</span><strong>{formatPrice(event.price)}</strong><small>per person</small></div><Link className="button button-dark" href="/auth/login">Log in to book</Link></div>;
  if (event.price > 0) return razorpayKeyId ? <RazorpayCheckout eventId={event.id} price={event.price} seats={seats} keyId={razorpayKeyId} /> : <div className="booking-panel"><div><span className="panel-label">ONLINE CHECKOUT</span><strong>{formatPrice(event.price)} per ticket</strong><small>Payments are not configured yet.</small></div></div>;
  return <form className="ticket-booking-form" action={formAction}>
    <input type="hidden" name="eventId" value={event.id} />
    <label>Tickets<select name="tickets" defaultValue="1">{Array.from({ length: Math.min(8, seats) }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? "ticket" : "tickets"}</option>)}</select></label>
    <div><span className="panel-label">PRICE PER TICKET</span><strong>{formatPrice(event.price)}</strong></div>
    <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Booking..." : "Book tickets"}</button>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
  </form>;
}
