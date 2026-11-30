import Link from "next/link";
import { EventItem, formatEventDate, formatPrice } from "@/lib/events";

export function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="event-card">
      <Link href={`/events/${event.id}`} className={`event-art art-${event.palette}`} style={event.imageUrl ? { backgroundImage: `linear-gradient(#17171722,#17171722), url("${event.imageUrl}")`, backgroundPosition: "center", backgroundSize: "cover" } : undefined} aria-label={`View ${event.title}`}>
        <span className="art-orbit orbit-one" />
        <span className="art-orbit orbit-two" />
        <span className="art-symbol">{event.icon}</span>
        <span className="art-label">{event.category}</span>
      </Link>
      <div className="event-card-copy">
        <div className="event-card-top"><span>{formatEventDate(event.date)}</span><span className="event-price">From {formatPrice(event.price)}</span></div>
        <h3><Link href={`/events/${event.id}`}>{event.title}</Link></h3>
        <p className="event-location"><span aria-hidden="true">⌖</span> {event.location}{event.availableSeats !== undefined && <span className="event-availability">{event.availableSeats} left</span>}</p>
        <Link className="event-book-link" href={`/events/${event.id}`} aria-label={`${event.availableSeats === 0 ? "Join the waitlist for" : "Book tickets for"} ${event.title}`}>
          {event.availableSeats === 0 ? "Join waitlist" : "Book tickets"}<span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}
