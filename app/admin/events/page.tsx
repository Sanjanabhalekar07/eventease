import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Event from "@/models/Event";
import { formatEventDate, formatPrice } from "@/lib/events";
import { DeleteEventButton } from "@/components/delete-event-button";

export default function AdminEventsPage() {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading organizer events...</main>}><AdminEventsList /></Suspense>;
}

async function AdminEventsList() {
  await connection();
  await connectToDatabase();
  const events = await Event.find().sort({ date: -1 }).select("title category date price totalSeats availableSeats").lean();
  return <main className="page-wrap admin-content"><div className="admin-heading"><div><p className="eyebrow section-eyebrow">ORGANIZER DASHBOARD</p><h1>Your events</h1><p>Manage the details, availability, and attendees for your events.</p></div><Link className="button button-dark" href="/admin/events/new">Create an event <span aria-hidden="true">＋</span></Link></div>
    {events.length === 0 ? <div className="admin-empty"><h2>Your first event starts here.</h2><p>Create an event to make it available on the discovery pages.</p><Link className="button button-dark" href="/admin/events/new">Create an event <span aria-hidden="true">↗</span></Link></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Event</th><th>Date</th><th>Tickets</th><th>Price</th><th>Manage</th></tr></thead><tbody>{events.map((event) => { const id = String(event._id); const sold = event.totalSeats - event.availableSeats; return <tr key={id}><td><strong>{event.title}</strong><small>{event.category}</small></td><td>{formatEventDate(event.date)}</td><td>{sold} / {event.totalSeats} sold</td><td>{formatPrice(event.price)}</td><td><div className="table-actions"><Link className="table-action" href={`/admin/events/${id}/edit`}>Edit</Link><Link className="table-action" href={`/admin/events/${id}/bookings`}>Bookings</Link><DeleteEventButton eventId={id} title={event.title} /></div></td></tr>; })}</tbody></table></div>}
  </main>;
}
