"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createEventAction, updateEventAction, type EventFormState } from "@/app/admin/events/actions";
import type { EventItem } from "@/lib/events";

const initialState: EventFormState = {};

export function AdminEventForm({ event }: { event?: EventItem }) {
  const isEdit = Boolean(event);
  const [state, formAction, pending] = useActionState(isEdit ? updateEventAction : createEventAction, initialState);
  return <form className="admin-form" action={formAction}>
    {event && <input type="hidden" name="eventId" value={event.id} />}
    <div className="admin-form-grid">
      <label>Event title<input name="title" defaultValue={event?.title} minLength={3} maxLength={140} required /></label>
      <label>Category<input name="category" defaultValue={event?.category} placeholder="Music, Arts, Workshop…" maxLength={60} required /></label>
      <label className="form-wide">Description<textarea name="description" defaultValue={event?.description} minLength={10} maxLength={5000} rows={5} required /></label>
      <label>Location<input name="location" defaultValue={event?.location} placeholder="City, State" maxLength={180} required /></label>
      <label>Poster image URL<input name="imageUrl" type="url" defaultValue={event?.imageUrl} placeholder="https://…" /></label>
      <label>Date<input name="date" type="date" defaultValue={event?.date} required /></label>
      <label>Start time<input name="time" type="time" defaultValue={event?.timeValue ?? "18:00"} required /></label>
      <label>Ticket price (₹)<input name="price" type="number" min="0" max="1000000" step="1" defaultValue={event?.price ?? 0} required /></label>
      <label>Total seats<input name="totalSeats" type="number" min="1" max="100000" step="1" defaultValue={event?.totalSeats ?? 50} required /></label>
      <label>Cancellation cutoff (hours before event)<input name="cancellationCutoffHours" type="number" min="0" max="8760" step="1" defaultValue={event?.cancellationCutoffHours ?? 24} required /></label>
    </div>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <div className="admin-form-actions"><Link className="button button-outline" href="/admin/events">Cancel</Link><button className="button button-dark" type="submit" disabled={pending}>{pending ? "Saving…" : isEdit ? "Save changes" : "Create event"}<span aria-hidden="true">↗</span></button></div>
  </form>;
}
