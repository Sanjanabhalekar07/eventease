"use client";

import { useActionState } from "react";
import { cancelBookingAction, type BookingActionState } from "@/app/bookings/actions";

const initialState: BookingActionState = {};

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState(cancelBookingAction, initialState);
  return <form action={formAction} onSubmit={(event) => { if (!window.confirm("Cancel this booking? The seats will be released and this booking code will no longer be valid.")) event.preventDefault(); }}>
    <input type="hidden" name="bookingId" value={bookingId} /><button className="button button-outline cancel-button" type="submit" disabled={pending}>{pending ? "Cancelling…" : "Cancel booking"}</button>{state.error && <p className="form-error" role="alert">{state.error}</p>}
  </form>;
}
