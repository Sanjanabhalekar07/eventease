import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AdminSidebar } from "@/components/admin-sidebar";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <Suspense fallback={<div className="page-wrap loading-panel">Opening organizer tools…</div>}><AdminArea>{children}</AdminArea></Suspense>;
}

async function AdminArea({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (user.role !== "admin") redirect("/profile");
  return <div className="admin-shell"><AdminSidebar user={user} /><div className="admin-main"><header className="admin-topbar"><div><span className="admin-topbar-kicker">EVENTEASE</span><span className="admin-topbar-divider">/</span><span>Organizer dashboard</span></div><span className="admin-topbar-status"><i /> Admin access</span></header><div className="admin-workspace">{children}</div></div></div>;
}
