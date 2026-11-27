import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { logoutAction } from "@/app/auth/actions";

export default function ProfilePage() {
  return <Suspense fallback={<main className="page-wrap loading-panel">Opening your profile…</main>}><ProfileContent /></Suspense>;
}

async function ProfileContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  return <main className="events-page"><header className="events-nav page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><div className="profile-actions">{user.role === "admin" && <Link href="/admin/events">Admin dashboard</Link>}<form action={logoutAction}><button className="text-button" type="submit">Log out</button></form></div></header><section className="page-wrap profile-content"><p className="eyebrow section-eyebrow">YOUR EVENTEASE</p><h1>Hey, <span>{user.name.split(" ")[0]}.</span></h1><p className="profile-email">{user.email}</p><div className="profile-empty"><span className="profile-icon">✳</span><h2>Your plans will live here.</h2><p>When you book your first event, you’ll find your tickets and booking details in this space.</p><Link className="button button-dark" href="/events">Discover events <span aria-hidden="true">↗</span></Link></div></section></main>;
}
