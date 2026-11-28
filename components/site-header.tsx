import Link from "next/link";
import { logoutAction } from "@/app/auth/actions";

export type SiteHeaderUser = { name: string; role: "user" | "admin" };

type SiteHeaderProps = {
  user: SiteHeaderUser | null;
  variant?: "hero" | "standard" | "admin";
};

export function SiteHeader({ user, variant = "standard" }: SiteHeaderProps) {
  return <header className={`site-header page-wrap site-header-${variant}`}>
    <Link className="brand" href="/" aria-label="Eventease home"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link>
    <nav className="site-navigation" aria-label="Main navigation">
      <Link href="/">Home</Link>
      <Link href="/events">Discover</Link>
      {user?.role === "admin" && variant !== "admin" && <Link href="/admin/events">Organizer</Link>}
      {variant === "admin" && <>
        <Link href="/admin/events">Events</Link>
        <Link href="/admin/events/new">New event</Link>
        <Link href="/admin/categories">Categories</Link>
      </>}
    </nav>
    <div className="site-account">
      {user ? <>
        <Link className="site-profile-link" href="/profile">Profile</Link>
        <form action={logoutAction}><button className="text-button" type="submit">Log out</button></form>
      </> : <>
        <Link className="login-link" href="/auth/login">Log in</Link>
        <Link className="button button-dark button-small" href="/auth/register">Get started <span aria-hidden="true">↗</span></Link>
      </>}
    </div>
  </header>;
}
