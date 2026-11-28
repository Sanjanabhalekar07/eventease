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

export default function BookingDetailsPage({ params }: PageProps<"/bookings/[id]">) {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading booking…</main>}><BookingContent params={params} /></Suspense>;
}

async function BookingContent({ params }: PageProps<"/bookings/[id]">) {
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
  return <main className="events-page"><header className="events-nav page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><Link className="login-link" href="/profile">← Your bookings</Link></header><section className="page-wrap booking-detail"><p className="eyebrow section-eyebrow">BOOKING DETAILS</p><div className="booking-confirmation"><span className={`status-pill status-${booking.status}`}>{booking.status}</span><h1>{booking.status === "confirmed" ? "You’re all set." : "Booking cancelled."}</h1><p>{booking.status === "confirmed" ? "Your spot is saved. Keep this booking code handy." : "This booking has been cancelled and the tickets released."}</p><div className="booking-code"><span>BOOKING CODE</span><strong>{booking.bookingCode}</strong></div>{booking.status === "confirmed" && <BookingQr bookingCode={booking.bookingCode} />}<div className="booking-receipt"><div><span>Event</span><strong>{event.title}</strong></div><div><span>When</span><strong>{formatEventDate(event.date)}{event.time ? ` · ${event.time}` : ""}</strong></div><div><span>Where</span><strong>{event.location}</strong></div><div><span>Tickets</span><strong>{booking.tickets}</strong></div><div><span>Total</span><strong>{formatPrice(booking.totalPrice)}</strong></div></div>{canCancel && <div className="booking-cancel"><p>You can cancel until {event.cancellationCutoffHours ?? 24} hours before the event. Paid bookings are refunded to the original payment method.</p><CancelBookingButton bookingId={String(booking._id)} /></div>}{booking.status === "confirmed" && !canCancel && ownerId === user.id && <p className="cancel-closed">The cancellation window for this event has closed.</p>}{refundPending && <div className="booking-cancel"><p>The tickets are released. Your refund is still pending; retry if it has not updated.</p><CancelBookingButton bookingId={String(booking._id)} retryRefund /></div>}{booking.status === "cancelled" && booking.refundStatus === "submitted" && ownerId === user.id && <p className="cancel-closed">Your payment refund has been submitted to Razorpay.</p>}<Link className="button button-outline booking-back" href="/events">Find another event <span aria-hidden="true">↗</span></Link></div></section></main>;
}
