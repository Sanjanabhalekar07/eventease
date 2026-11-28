import Link from "next/link";
import { Suspense } from "react";
import { AdminEventForm } from "@/components/admin-event-form";
import { getEventCategories } from "@/lib/categories";

export default function NewEventPage() {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading event form...</main>}><NewEventContent /></Suspense>;
}

async function NewEventContent() {
  const categories = await getEventCategories();
  return <main className="page-wrap admin-content"><div className="admin-heading"><div><p className="eyebrow section-eyebrow">ORGANIZER DASHBOARD</p><h1>Create an event</h1><p>Share the details so people know what they are showing up for.</p></div><Link className="text-link" href="/admin/events">Back to events</Link></div><AdminEventForm categories={categories.map((category) => category.name)} /></main>;
}
