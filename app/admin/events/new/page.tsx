import Link from "next/link";
import { AdminEventForm } from "@/components/admin-event-form";

export default function NewEventPage() {
  return <main className="page-wrap admin-content"><div className="admin-heading"><div><p className="eyebrow section-eyebrow">ORGANIZER DASHBOARD</p><h1>Create an event</h1><p>Share the details so people know what they’re showing up for.</p></div><Link className="text-link" href="/admin/events">← All events</Link></div><AdminEventForm /></main>;
}
