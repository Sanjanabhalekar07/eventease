import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { connectToDatabase } from "@/lib/db";
import { formatEventDate, formatPrice } from "@/lib/events";
import Booking from "@/models/Booking";
import { CancelBookingButton } from "@/components/cancel-booking-button";
import { BookingQr } from "@/components/booking-qr";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export default function BookingDetailsPage({ params }: PageProps<"/bookings/[id]">) {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading booking…</main>}><BookingContent params={params} /></Suspense>;
}

async function BookingContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  await connectToDatabase();
  const booking = await Booking.findById(id).populate("eventId", "title date time location cancellationCutoffHours").lean();
  if (!booking) notFound();
  const ownerId = String(booking.userId);
  if (ownerId !== user.id && user.role !== "admin") notFound();
  const event = booking.eventId as unknown as { _id: unknown; title: string; date: Date; time?: string; location: string; cancellationCutoffHours?: number } | null;
  if (!event) notFound();
  const canCancel = booking.status === "confirmed" && Date.now() < event.date.getTime() - (event.cancellationCutoffHours ?? 24) * 60 * 60 * 1000 && ownerId === user.id;
  const refundPending = booking.status === "cancelled" && booking.refundStatus === "pending" && ownerId === user.id;
  return <main className="events-page account-page-shell">
    <SiteHeader user={user} />
    <section className="page-wrap booking-detail">
      <div className="booking-page-intro"><p className="eyebrow section-eyebrow">YOUR EVENTEASE · BOOKING DETAILS</p><h1>Your plan is <span>{booking.status === "confirmed" ? "all set." : "updated."}</span></h1><p>{booking.status === "confirmed" ? "Your ticket is ready. Keep this page handy when it’s time to go." : "This booking has been cancelled and the tickets released."}</p></div>
      <div className="booking-layout">
      <article className={`booking-confirmation booking-card-${booking.status}`}>
        <div className="booking-card-topline"><span className={`status-pill status-${booking.status}`}>{booking.status}</span><span className="booking-card-mark" aria-hidden="true">{booking.status === "confirmed" ? "✳" : "↺"}</span></div>
        <h2>{booking.status === "confirmed" ? "You’re on the list." : "Booking cancelled."}</h2>
        <p className="booking-card-description">{booking.status === "confirmed" ? "Show your QR ticket at the door. We’ll see you there." : "Your booking is cancelled. The ticket quantity has been released."}</p>
        <div className="booking-ticket">
          <div className="booking-ticket-details"><span className="booking-ticket-label">YOUR EVENT</span><h3>{event.title}</h3><p>{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</p><p>{event.location}</p><div className="booking-code"><span>BOOKING CODE</span><strong>{booking.bookingCode}</strong></div></div>
          {booking.status === "confirmed" && <BookingQr bookingCode={booking.bookingCode} />}
        </div>
        <div className="booking-receipt"><div><span>Tickets</span><strong>{booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}</strong></div><div><span>Total paid</span><strong>{formatPrice(booking.totalPrice)}</strong></div><div><span>Booking status</span><strong className="receipt-status">{booking.status}</strong></div></div>
        {canCancel && <div className="booking-cancel"><p>You can cancel until {event.cancellationCutoffHours ?? 24} hours before the event. Paid bookings are refunded to the original payment method.</p><CancelBookingButton bookingId={String(booking._id)} /></div>}
        {booking.status === "confirmed" && !canCancel && ownerId === user.id && <p className="cancel-closed">The cancellation window for this event has closed.</p>}
        {refundPending && <div className="booking-cancel"><p>The tickets are released. Your refund is still pending; retry if it has not updated.</p><CancelBookingButton bookingId={String(booking._id)} retryRefund /></div>}
        {booking.status === "cancelled" && booking.refundStatus === "submitted" && ownerId === user.id && <p className="cancel-closed">Your payment refund has been submitted to Razorpay.</p>}
        <div className="booking-card-actions"><Link className="button button-dark" href="/events">Find another event <span aria-hidden="true">↗</span></Link><Link className="booking-profile-link" href="/profile">Back to profile</Link></div>
      </article>
      <aside className="booking-aside">
        <div className="booking-poster"><span className="poster-orbit poster-orbit-one"/><span className="poster-orbit poster-orbit-two"/><div className="poster-topline"><span>EVENTEASE</span><span>YOUR TICKET</span></div><span className="poster-symbol" aria-hidden="true">✳</span><div className="poster-copy"><span>{booking.status === "confirmed" ? "A GOOD PLAN AHEAD" : "BOOKING UPDATE"}</span><h2>{event.title}</h2><p>{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</p></div><div className="poster-bottom"><span>{event.location}</span><span>NO. {booking.bookingCode.slice(-4)}</span></div></div>
        <div className="booking-aside-note"><span className="aside-note-icon" aria-hidden="true">{booking.status === "confirmed" ? "✦" : "↺"}</span><div><h3>{booking.status === "confirmed" ? "Before you go" : "Need another plan?"}</h3><p>{booking.status === "confirmed" ? "Keep your QR code and booking reference ready to make entry quick and easy." : "Browse upcoming events and find something new to look forward to."}</p></div>{booking.status === "cancelled" && <Link href="/events">Browse events ↗</Link>}</div>
      </aside>
      </div>
    </section>
    <SiteFooter />
  </main>;
}
