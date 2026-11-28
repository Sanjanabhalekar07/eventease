"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createEventAction, updateEventAction, type EventFormState } from "@/app/admin/events/actions";
import type { EventItem } from "@/lib/events";

const initialState: EventFormState = {};

export function AdminEventForm({ event, categories }: { event?: EventItem; categories: string[] }) {
  const isEdit = Boolean(event);
  const [state, formAction, pending] = useActionState(isEdit ? updateEventAction : createEventAction, initialState);
  const [posterUrl, setPosterUrl] = useState(event?.imageUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function uploadPoster(file?: File) {
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const data = new FormData();
      data.set("file", file);
      const response = await fetch("/api/admin/poster-upload", { method: "POST", body: data });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "The poster could not be uploaded.");
      setPosterUrl(result.url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "The poster could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  return <form className="admin-form" action={formAction}>
    {event && <input type="hidden" name="eventId" value={event.id} />}
    <div className="admin-form-grid">
      <label>Event title<input name="title" defaultValue={event?.title} minLength={3} maxLength={140} required /></label>
      <label>Category<select name="category" defaultValue={event?.category ?? ""} required><option value="" disabled>Select a category</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
      <label className="form-wide">Description<textarea name="description" defaultValue={event?.description} minLength={10} maxLength={5000} rows={5} required /></label>
      <label>Location<input name="location" defaultValue={event?.location} placeholder="City, State" maxLength={180} required /></label>
      <label>Poster image URL<input name="imageUrl" type="text" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="Paste a URL or upload below" /></label>
      <label>Date<input name="date" type="date" defaultValue={event?.date} required /></label>
      <label>Start time<input name="time" type="time" defaultValue={event?.timeValue ?? "18:00"} required /></label>
      <label>Ticket price (₹)<input name="price" type="number" min="0" max="1000000" step="1" defaultValue={event?.price ?? 0} required /></label>
      <label>Total seats<input name="totalSeats" type="number" min="1" max="100000" step="1" defaultValue={event?.totalSeats ?? 50} required /></label>
      <label>Cancellation cutoff (hours before event)<input name="cancellationCutoffHours" type="number" min="0" max="8760" step="1" defaultValue={event?.cancellationCutoffHours ?? 24} required /></label>
    </div>
    <p className="category-form-hint">Need a different option? <Link href="/admin/categories">Manage categories</Link>.</p>
    <label className="poster-upload-label">Or upload a poster<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => void uploadPoster(e.target.files?.[0])} /><small>JPEG, PNG, WebP, or GIF · up to 5 MB</small></label>
    {uploading && <p className="upload-status" role="status">Uploading poster…</p>}
    {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
    {posterUrl && <div className="poster-preview" role="img" aria-label="Event poster preview" style={{ backgroundImage: `url("${posterUrl}")` }}><button type="button" onClick={() => setPosterUrl("")}>Remove poster</button></div>}
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <div className="admin-form-actions"><Link className="button button-outline" href="/admin/events">Cancel</Link><button className="button button-dark" type="submit" disabled={pending || uploading}>{pending ? "Saving…" : isEdit ? "Save changes" : "Create event"}<span aria-hidden="true">↗</span></button></div>
  </form>;
}
