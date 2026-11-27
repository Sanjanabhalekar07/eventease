import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventById } from "@/lib/event-queries";
import { AdminEventForm } from "@/components/admin-event-form";

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]/edit">) {
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();
  return <main className="page-wrap admin-content"><div className="admin-heading"><div><p className="eyebrow section-eyebrow">ORGANIZER DASHBOARD</p><h1>Edit event</h1><p>Update the details for {event.title}.</p></div><Link className="text-link" href="/admin/events">← All events</Link></div><AdminEventForm event={event} /></main>;
}
