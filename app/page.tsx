import Link from "next/link";
import { Suspense } from "react";
import { EventBrowser } from "@/components/event-browser";
import { getUpcomingEvents } from "@/lib/event-queries";

function HomeLoading() { return <div className="page-wrap loading-panel" aria-label="Loading events">Finding good things to do…</div>; }

export default function Home() {
  return <Suspense fallback={<HomeLoading />}><HomeContent /></Suspense>;
}

async function HomeContent() {
  const events = await getUpcomingEvents();
  return (
    <main>
      <section className="hero">
        <div className="hero-nav page-wrap">
          <Link className="brand" href="/" aria-label="Eventease home"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link>
          <nav className="main-nav" aria-label="Main navigation"><Link className="nav-active" href="/events">Discover</Link><a href="#how-it-works">How it works</a><a href="#about">About</a></nav>
          <div className="nav-actions"><Link className="login-link" href="/auth/login">Log in</Link><Link className="button button-dark button-small" href="/auth/register">Get started <span aria-hidden="true">↗</span></Link></div>
        </div>
        <div className="hero-content page-wrap">
          <div className="hero-copy"><p className="eyebrow"><span className="eyebrow-dot" /> MAKE ROOM FOR A GOOD TIME</p><h1>Your next<br />favorite <span>thing.</span></h1><p className="hero-subtitle">Good things happen when you get out there. Find the little moments and big nights worth showing up for.</p><Link className="button button-dark hero-cta" href="#discover">Find your people <span aria-hidden="true">↗</span></Link><div className="social-proof"><div className="avatar-stack"><span>R</span><span>M</span><span>A</span><span>K</span></div><p><strong>12k+</strong> people found their thing<br />with Eventease</p></div></div>
          <div className="hero-art" aria-label="Abstract illustration of friends at a live music event" role="img"><div className="sun-disc"/><div className="hero-orbit orbit-a"/><div className="hero-orbit orbit-b"/><div className="hero-caption"><span className="caption-dot"/><span>GO WHERE THE GOOD IS</span><span className="caption-line"/></div><div className="hero-sticker">Good<br />things<br /><i>happen.</i></div><div className="hero-person person-one"><i/><b/></div><div className="hero-person person-two"><i/><b/></div><div className="hero-person person-three"><i/><b/></div><div className="hero-ground"/></div>
        </div>
        <div className="hero-bottom page-wrap"><span>SCROLL TO FIND YOUR NEXT</span><span className="scroll-mark">↓</span><span className="hero-bottom-right">LOCAL PLANS. GOOD PEOPLE. GREAT STORIES.</span></div>
      </section>
      <section className="discover-section page-wrap" id="discover"><div className="section-heading"><div><p className="eyebrow section-eyebrow">A LITTLE SOMETHING FOR EVERYONE</p><h2>Make a plan.<br /><span>Make a memory.</span></h2></div><p className="section-intro">From spontaneous weeknight plans to the thing you’ve been looking forward to all month. It starts here.</p></div><EventBrowser compact events={events} /><div className="center-action"><Link className="button button-outline" href="/events">Explore all events <span aria-hidden="true">↗</span></Link></div></section>
      <section className="how-section" id="how-it-works"><div className="page-wrap how-inner"><p className="eyebrow">GOOD PLANS, MADE SIMPLE</p><h2>Less scrolling.<br /><span>More doing.</span></h2><div className="steps"><div><span>01</span><h3>Find your thing</h3><p>Browse experiences made for curious people and good company.</p></div><div><span>02</span><h3>Save your spot</h3><p>Book in a few taps. Your next story is already taking shape.</p></div><div><span>03</span><h3>Show up & enjoy</h3><p>We’ll handle the details. You just bring yourself.</p></div></div></div></section>
      <footer className="site-footer page-wrap" id="about"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><p>Make room for a good time.</p><span>© 2026 Eventease</span></footer>
    </main>
  );
}
