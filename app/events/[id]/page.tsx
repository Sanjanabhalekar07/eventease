import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { formatEventDate } from "@/lib/events";
import { getEventById } from "@/lib/event-queries";
import { getCurrentUser } from "@/lib/session";
import { TicketBookingForm } from "@/components/ticket-booking-form";
import { connectToDatabase } from "@/lib/db";
import WaitlistEntry from "@/models/WaitlistEntry";

export default function EventDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading event…</main>}><EventDetails params={params} /></Suspense>;
}

async function EventDetails({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();
  const user = await getCurrentUser();
  let alreadyWaiting = false;
  let availabilityNotified = false;
  if (user && event.availableSeats === 0 && process.env.MONGODB_URI) {
    await connectToDatabase();
    const entry = await WaitlistEntry.findOne({ eventId: event.id, userId: user.id, status: "waiting" }).select("notifiedAt").lean();
    alreadyWaiting = Boolean(entry);
    availabilityNotified = Boolean(entry?.notifiedAt);
  }

  return <main className="events-page"><header className="events-nav page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><Link className="login-link" href="/events">← All events</Link></header><article className="event-detail page-wrap"><div className={`event-detail-art art-${event.palette}`} style={event.imageUrl ? { backgroundImage: `linear-gradient(#17171722,#17171722), url("${event.imageUrl}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}><span className="art-orbit orbit-one"/><span className="art-orbit orbit-two"/><span className="art-symbol">{event.icon}</span><span className="art-label">{event.category}</span></div><div className="detail-copy"><p className="eyebrow section-eyebrow">{event.category.toUpperCase()} · EVENTEASE PICKS</p><h1>{event.title}</h1><div className="detail-facts"><span>◷ &nbsp;{formatEventDate(event.date)} · {event.time}</span><span>⌖ &nbsp;{event.location}</span>{event.availableSeats !== undefined && <span>◉ &nbsp;{event.availableSeats} seats available</span>}</div><p className="detail-description">{event.description || "A little something to look forward to. Get together, discover something new, and make an ordinary day feel like a story worth telling."}</p><TicketBookingForm event={event} signedIn={Boolean(user)} alreadyWaiting={alreadyWaiting} availabilityNotified={availabilityNotified} razorpayKeyId={process.env.RAZORPAY_KEY_ID ?? ""} /></div></article><footer className="site-footer page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><p>Make room for a good time.</p><span>© 2026 Eventease</span></footer></main>;
}
