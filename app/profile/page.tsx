import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/site-header";
import { connectToDatabase } from "@/lib/db";
import Booking from "@/models/Booking";
import { formatEventDate, formatPrice } from "@/lib/events";
import { ProfileSettingsForm } from "@/components/profile-settings-form";
import { ProfileWaitlist } from "@/components/profile-waitlist";
import WaitlistEntry from "@/models/WaitlistEntry";
import { SiteFooter } from "@/components/site-footer";

export default function ProfilePage() {
  return <Suspense fallback={<main className="page-wrap loading-panel">Opening your profile…</main>}><ProfileContent /></Suspense>;
}

async function ProfileContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  await connectToDatabase();
  const bookings = await Booking.find({ userId: user.id }).sort({ createdAt: -1 }).populate("eventId", "title date location").lean();
  const waitlistDocuments = await WaitlistEntry.find({ userId: user.id, status: "waiting" }).sort({ createdAt: -1 }).populate("eventId", "title date").lean();
  const waitlistEntries = waitlistDocuments.flatMap((entry) => {
    const event = entry.eventId as unknown as { _id: unknown; title: string; date: Date } | null;
    return event ? [{ id: String(entry._id), eventId: String(event._id), title: event.title, date: event.date, tickets: entry.tickets, createdAt: entry.createdAt }] : [];
  });
  const confirmedBookings = bookings.filter((booking) => booking.status === "confirmed");
  const ticketsBooked = confirmedBookings.reduce((sum, booking) => sum + booking.tickets, 0);
  return <main className="events-page account-page-shell">
    <SiteHeader user={user} />
    <section className="page-wrap profile-content">
      <div className="profile-welcome"><p className="eyebrow section-eyebrow">YOUR EVENTEASE</p><h1>Good to see you, <span>{user.name.split(" ")[0]}.</span></h1><p>All your plans, tickets, and account details in one place.</p></div>
      <div className="profile-overview">
        <div className="profile-heading">
          {user.avatarUrl ? <img className="profile-avatar" src={user.avatarUrl} alt={`${user.name} avatar`} /> : <span className="profile-avatar profile-avatar-fallback" aria-hidden="true">{user.name.split(/\s+/).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase()}</span>}
          <div className="profile-identity"><div className="profile-member-label">EVENTEASE MEMBER</div><strong>{user.name}</strong><p className="profile-email">{user.email}</p></div>
          <span className="profile-sparkle" aria-hidden="true">✳</span>
        </div>
        <div className="profile-stats"><div><div className="profile-stat-label">CONFIRMED BOOKINGS</div><strong>{confirmedBookings.length}</strong></div><div><div className="profile-stat-label">TICKETS SAVED</div><strong>{ticketsBooked}</strong></div><div><div className="profile-stat-label">ACTIVE WAITLISTS</div><strong>{waitlistEntries.length}</strong></div></div>
      </div>
      <ProfileSettingsForm name={user.name} email={user.email} avatarUrl={user.avatarUrl} />
      <ProfileWaitlist entries={waitlistEntries} />
      <div className="profile-bookings-heading"><div><p className="eyebrow section-eyebrow">THE GOOD STUFF</p><h2>Your bookings</h2><p>Your tickets and booking details, all together.</p></div><Link className="text-link" href="/events">Find another event <span aria-hidden="true">↗</span></Link></div>
      {bookings.length === 0 ? <div className="profile-empty"><span className="profile-icon">✳</span><h2>Your plans will live here.</h2><p>When you book your first event, you’ll find your tickets and booking details in this space.</p><Link className="button button-dark" href="/events">Discover events <span aria-hidden="true">↗</span></Link></div> : <div className="user-booking-list">{bookings.map((booking) => { const event = booking.eventId as unknown as { _id: unknown; title: string; date?: Date; location?: string } | null; return <Link className="user-booking-card" href={`/bookings/${booking._id}`} key={String(booking._id)}><div className="user-booking-main"><span className={`status-pill status-${booking.status}`}>{booking.status}</span><h3>{event?.title ?? "Event details unavailable"}</h3><p>{event?.date ? formatEventDate(event.date) : "Date unavailable"}{event?.location ? ` · ${event.location}` : ""}</p></div><div className="user-booking-meta"><strong>{formatPrice(booking.totalPrice)}</strong><small>{booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} · {booking.bookingCode}</small><span aria-hidden="true">↗</span></div></Link>; })}</div>}
    </section>
    <SiteFooter />
  </main>;
}
