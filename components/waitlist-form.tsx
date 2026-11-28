"use client";

import { useActionState } from "react";
import { joinWaitlistAction, type WaitlistFormState } from "@/app/events/waitlist-actions";

const initialState: WaitlistFormState = {};

export function WaitlistForm({ eventId, alreadyWaiting, availabilityNotified }: { eventId: string; alreadyWaiting: boolean; availabilityNotified: boolean }) {
  const [state, formAction, pending] = useActionState(joinWaitlistAction, initialState);
  if (alreadyWaiting && !state.success) return <div className="waitlist-panel"><strong>You’re on the waitlist</strong><p>{availabilityNotified ? "We emailed you that seats reopened. Booking is first come, first served, so check availability here." : "Check this event again if seats become available. A waitlist entry does not hold a seat."}</p></div>;
  return <form className="waitlist-panel" action={formAction}>
    <input type="hidden" name="eventId" value={eventId} />
    <div><span className="panel-label">SOLD OUT</span><strong>Join the waitlist</strong><p>We’ll add you to the organizer’s waitlist. You can book if seats open up.</p></div>
    <label>Tickets<select name="tickets" defaultValue="1">{Array.from({ length: 8 }, (_, index) => index + 1).map((count) => <option key={count} value={count}>{count} {count === 1 ? "ticket" : "tickets"}</option>)}</select></label>
    <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Joining..." : "Join waitlist"}</button>
    {(state.error || state.success) && <p className={state.error ? "form-error" : "waitlist-success"} role="status">{state.error || state.success}</p>}
  </form>;
}
