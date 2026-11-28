"use client";

import { useMemo, useState } from "react";
import type { EventItem } from "@/lib/events";
import { EventCard } from "@/components/event-card";

export function EventBrowser({ compact = false, events }: { compact?: boolean; events: EventItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All events");
  const [location, setLocation] = useState("");
  const [fromDate, setFromDate] = useState("");
  const categories = useMemo(() => ["All events", ...Array.from(new Set(events.map((event) => event.category))).sort((a, b) => a.localeCompare(b))], [events]);
  const visibleEvents = useMemo(() => events.filter((event) => {
    const text = `${event.title} ${event.description ?? ""} ${event.category} ${event.location}`.normalize("NFKC").toLocaleLowerCase();
    return text.includes(query.normalize("NFKC").toLocaleLowerCase()) && (category === "All events" || event.category === category) && event.location.normalize("NFKC").toLocaleLowerCase().includes(location.normalize("NFKC").toLocaleLowerCase()) && (!fromDate || event.date >= fromDate);
  }), [events, query, category, location, fromDate]);

  return (
    <>
      <div className="browse-controls">
        <label className="search-field"><span aria-hidden="true">⌕</span><span className="sr-only">Search events</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events, artists, places..." /></label>
        <label className="location-field"><span aria-hidden="true">⌖</span><span className="sr-only">Filter by city</span><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Any city" /></label>
        <label className="date-field"><span className="sr-only">Events on or after</span><input type="date" aria-label="Events on or after" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></label>
      </div>
      <div className="category-tabs" aria-label="Filter by category">
        {categories.map((item) => <button key={item} type="button" className={category === item ? "category-tab active" : "category-tab"} onClick={() => setCategory(item)}>{item}</button>)}
      </div>
      <div className={compact ? "event-grid compact-grid" : "event-grid"}>
        {visibleEvents.slice(0, compact ? 3 : undefined).map((event) => <EventCard key={event.id} event={event} />)}
      </div>
      {visibleEvents.length === 0 && <p className="empty-state">No events match those filters. Try another search or city.</p>}
    </>
  );
}
