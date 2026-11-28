import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/site-header";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <Suspense fallback={<div className="page-wrap loading-panel">Opening organizer tools…</div>}><AdminArea>{children}</AdminArea></Suspense>;
}

async function AdminArea({ children }: { children: React.ReactNode }) {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (user.role !== "admin") redirect("/profile");
  return <div className="admin-shell"><SiteHeader user={user} variant="admin" />{children}</div>;
}
