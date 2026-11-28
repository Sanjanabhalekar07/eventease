import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import Event from "@/models/Event";
import Booking from "@/models/Booking";
import WaitlistEntry from "@/models/WaitlistEntry";
import { formatEventDate, formatPrice } from "@/lib/events";

export default function EventBookingsPage({ params }: PageProps<"/admin/events/[id]/bookings">) {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading event bookings...</main>}><EventBookings params={params} /></Suspense>;
}

async function EventBookings({ params }: PageProps<"/admin/events/[id]/bookings">) {
  await connection();
  const { id } = await params;
  await connectToDatabase();
  const event = await Event.findById(id).select("title date price totalSeats availableSeats").lean();
  if (!event) notFound();
  const [bookings, waitlist] = await Promise.all([
    Booking.find({ eventId: id }).sort({ createdAt: -1 }).populate("userId", "name email").lean(),
    WaitlistEntry.find({ eventId: id, status: "waiting" }).sort({ createdAt: 1 }).populate("userId", "name email").lean(),
  ]);
  const confirmed = bookings.filter((booking) => booking.status === "confirmed");
  const ticketCount = confirmed.reduce((total, booking) => total + booking.tickets, 0);

  return <main className="page-wrap admin-content">
    <div className="admin-heading"><div><p className="eyebrow section-eyebrow">EVENT ATTENDEES</p><h1>{event.title}</h1><p>{formatEventDate(event.date)} · {ticketCount} tickets sold · {event.availableSeats} seats left</p></div><div className="admin-heading-actions"><a className="button button-outline" href={`/admin/events/${id}/bookings/export`}>Export CSV <span aria-hidden="true">↓</span></a><a className="button button-outline" href={`/admin/events/${id}/bookings/export/pdf`}>Export PDF <span aria-hidden="true">↓</span></a><Link className="text-link" href="/admin/events">← All events</Link></div></div>
    <div className="booking-stats"><div><span>Tickets sold</span><strong>{ticketCount}</strong></div><div><span>Confirmed bookings</span><strong>{confirmed.length}</strong></div><div><span>Gross ticket value</span><strong>{formatPrice(confirmed.reduce((sum, booking) => sum + booking.totalPrice, 0))}</strong></div></div>
    {bookings.length === 0 ? <div className="admin-empty"><h2>No bookings yet.</h2><p>Bookings for this event will appear here.</p></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Attendee</th><th>Booking code</th><th>Tickets</th><th>Total</th><th>Status</th><th>Booked</th></tr></thead><tbody>{bookings.map((booking) => { const attendee = booking.userId as unknown as { name?: string; email?: string } | null; return <tr key={String(booking._id)}><td><strong>{attendee?.name ?? "Deleted account"}</strong><small>{attendee?.email ?? "—"}</small></td><td><code>{booking.bookingCode}</code></td><td>{booking.tickets}</td><td>{formatPrice(booking.totalPrice)}</td><td><span className={`status-pill status-${booking.status}`}>{booking.status}</span></td><td>{formatEventDate(booking.createdAt)}</td></tr>; })}</tbody></table></div>}
    <div className="waitlist-admin-heading"><div><h2>Waitlist</h2><p>People waiting for seats to reopen, ordered by signup time.</p></div><span>{waitlist.length} waiting</span></div>
    {waitlist.length === 0 ? <div className="admin-empty"><h2>No one is waiting.</h2><p>Waitlist sign-ups appear here when this event sells out.</p></div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Position</th><th>Attendee</th><th>Tickets requested</th><th>Joined</th><th>Availability email</th></tr></thead><tbody>{waitlist.map((entry, index) => { const attendee = entry.userId as unknown as { name?: string; email?: string } | null; return <tr key={String(entry._id)}><td>{index + 1}</td><td><strong>{attendee?.name ?? "Deleted account"}</strong><small>{attendee?.email ?? "—"}</small></td><td>{entry.tickets}</td><td>{formatEventDate(entry.createdAt)}</td><td>{entry.notifiedAt ? `Sent ${formatEventDate(entry.notifiedAt)}` : "Not sent"}</td></tr>; })}</tbody></table></div>}
  </main>;
}
