import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EventBrowser } from "@/components/event-browser";
import { SiteHeader } from "@/components/site-header";
import { getUpcomingEvents } from "@/lib/event-queries";
import { getCurrentUser } from "@/lib/session";

function EventsLoading() { return <main className="events-page"><SiteHeader user={null} /><div className="page-wrap loading-panel">Finding events…</div></main>; }

export default function EventsPage() {
  return <Suspense fallback={<EventsLoading />}><EventsContent /></Suspense>;
}

async function EventsContent() {
  await connection();
  const [events, user] = await Promise.all([getUpcomingEvents(), getCurrentUser()]);
  return <main className="events-page"><SiteHeader user={user} /><section className="page-wrap events-content"><p className="eyebrow section-eyebrow">GOOD THINGS ARE HAPPENING</p><h1>Find your <span>next thing.</span></h1><p className="events-lede">Little plans, big nights, new favorite people. It’s all out there.</p><EventBrowser events={events} /></section><footer className="site-footer page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><p>Make room for a good time.</p><span>© 2026 Eventease</span></footer></main>;
}
