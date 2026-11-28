import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { logoutAction } from "@/app/auth/actions";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <Suspense fallback={<div className="page-wrap loading-panel">Opening organizer tools…</div>}><AdminArea>{children}</AdminArea></Suspense>;
}

async function AdminArea({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (user.role !== "admin") redirect("/profile");
  return <div className="admin-shell"><header className="admin-nav page-wrap"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><nav><Link href="/admin/events">Events</Link><Link href="/admin/events/new">New event</Link><Link href="/admin/categories">Categories</Link></nav><div><span>{user.name}</span><form action={logoutAction}><button className="text-button" type="submit">Log out</button></form></div></header>{children}</div>;
}
