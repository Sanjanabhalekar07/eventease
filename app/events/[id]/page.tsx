import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { formatEventDate, formatPrice } from "@/lib/events";
import { getEventById } from "@/lib/event-queries";

export default function EventDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading event…</main>}><EventDetails params={params} /></Suspense>;
}

async function EventDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await getEventById(id);
  if (!event) notFound();

  return <main className="events-page"><header className="events-nav page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><Link className="login-link" href="/events">← All events</Link></header><article className="event-detail page-wrap"><div className={`event-detail-art art-${event.palette}`} style={event.imageUrl ? { backgroundImage: `linear-gradient(#17171722,#17171722), url("${event.imageUrl}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined}><span className="art-orbit orbit-one"/><span className="art-orbit orbit-two"/><span className="art-symbol">{event.icon}</span><span className="art-label">{event.category}</span></div><div className="detail-copy"><p className="eyebrow section-eyebrow">{event.category.toUpperCase()} · EVENTEASE PICKS</p><h1>{event.title}</h1><div className="detail-facts"><span>◷ &nbsp;{formatEventDate(event.date)} · {event.time}</span><span>⌖ &nbsp;{event.location}</span>{event.availableSeats !== undefined && <span>◉ &nbsp;{event.availableSeats} seats available</span>}</div><p className="detail-description">{event.description || "A little something to look forward to. Get together, discover something new, and make an ordinary day feel like a story worth telling."}</p><div className="booking-panel"><div><span className="panel-label">TICKETS FROM</span><strong>{formatPrice(event.price)}</strong><small>per person · booking opens soon</small></div><button type="button" className="button button-dark" disabled>Booking coming soon</button></div></div></article><footer className="site-footer page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><p>Make room for a good time.</p><span>© 2026 Eventease</span></footer></main>;
}
