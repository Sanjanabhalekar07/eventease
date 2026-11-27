import Link from "next/link";
import { EventBrowser } from "@/components/event-browser";
import { getUpcomingEvents } from "@/lib/event-queries";

export default async function EventsPage() {
  const events = await getUpcomingEvents();
  return <main className="events-page"><header className="events-nav page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><Link className="login-link" href="/">← Back home</Link></header><section className="page-wrap events-content"><p className="eyebrow section-eyebrow">GOOD THINGS ARE HAPPENING</p><h1>Find your <span>next thing.</span></h1><p className="events-lede">Little plans, big nights, new favorite people. It’s all out there.</p><EventBrowser events={events} /></section><footer className="site-footer page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><p>Make room for a good time.</p><span>© 2026 Eventease</span></footer></main>;
}
