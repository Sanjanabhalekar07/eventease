"use client";

import { useActionState } from "react";
import { deleteEventAction, type EventFormState } from "@/app/admin/events/actions";

const initialState: EventFormState = {};

export function DeleteEventButton({ eventId, title }: { eventId: string; title: string }) {
  const [state, formAction, pending] = useActionState(deleteEventAction, initialState);
  return <form action={formAction} onSubmit={(event) => { if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) event.preventDefault(); }}>
    <input type="hidden" name="eventId" value={eventId} /><button className="table-action danger" type="submit" disabled={pending}>{pending ? "Deleting…" : "Delete"}</button>{state.error && <span className="table-error" role="alert">{state.error}</span>}
  </form>;
}
