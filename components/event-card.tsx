import Link from "next/link";
import { EventItem, formatEventDate, formatPrice } from "@/lib/events";

export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="event-card">
      <Link href={`/events/${event.id}`} className={`event-art art-${event.palette}`} aria-label={`View ${event.title}`}>
        <span className="art-orbit orbit-one" />
        <span className="art-orbit orbit-two" />
        <span className="art-symbol">{event.icon}</span>
        <span className="art-label">{event.category}</span>
      </Link>
      <div className="event-card-copy">
        <div className="event-card-top"><span>{formatEventDate(event.date)}</span><span className="event-price">From {formatPrice(event.price)}</span></div>
        <h3><Link href={`/events/${event.id}`}>{event.title}</Link></h3>
        <p className="event-location"><span aria-hidden="true">⌖</span> {event.location}</p>
      </div>
    </article>
  );
}
