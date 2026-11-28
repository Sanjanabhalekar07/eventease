import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getEventById } from "@/lib/event-queries";
import { getEventCategories } from "@/lib/categories";
import { AdminEventForm } from "@/components/admin-event-form";

export default function EditEventPage({ params }: PageProps<"/admin/events/[id]/edit">) {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading event...</main>}><EditEventContent params={params} /></Suspense>;
}

async function EditEventContent({ params }: PageProps<"/admin/events/[id]/edit">) {
  const { id } = await params;
  const categories = await getEventCategories();
  const event = await getEventById(id);
  if (!event) notFound();
  return <main className="page-wrap admin-content"><div className="admin-heading"><div><p className="eyebrow section-eyebrow">ORGANIZER DASHBOARD</p><h1>Edit event</h1><p>Update the details for {event.title}.</p></div><Link className="text-link" href="/admin/events">Back to events</Link></div><AdminEventForm event={event} categories={categories.map((category) => category.name)} /></main>;
}
