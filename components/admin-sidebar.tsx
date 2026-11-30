"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/auth/actions";

type AdminSidebarProps = { user: { name: string } };

const navigation = [
  { href: "/admin/events", label: "Events", icon: "▦", exact: true },
  { href: "/admin/events/new", label: "Create event", icon: "＋", exact: true },
  { href: "/admin/categories", label: "Categories", icon: "◈", exact: true },
];

export function AdminSidebar({ user }: AdminSidebarProps) {
  const pathname = usePathname();

  return <aside className="admin-sidebar">
    <Link className="admin-brand" href="/" aria-label="Eventease home"><span className="brand-mark">e</span><span>eventease<span className="brand-dot">.</span></span></Link>
    <div className="admin-sidebar-label">WORKSPACE</div>
    <nav className="admin-sidebar-nav" aria-label="Organizer dashboard">
      {navigation.map((item) => {
        const active = item.href === "/admin/events"
          ? pathname === item.href || (pathname.startsWith("/admin/events/") && !pathname.endsWith("/new"))
          : item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return <Link key={item.href} href={item.href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>
          <span className="admin-sidebar-icon" aria-hidden="true">{item.icon}</span>{item.label}
        </Link>;
      })}
    </nav>
    <div className="admin-sidebar-bottom">
      <Link href="/" className="admin-view-site"><span aria-hidden="true">↗</span> View public site</Link>
      <div className="admin-user-card"><span className="admin-user-avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span><div className="admin-user-info"><strong>{user.name}</strong><small>Administrator</small></div><form action={logoutAction}><button type="submit" aria-label="Log out" title="Log out">↗</button></form></div>
    </div>
  </aside>;
}
