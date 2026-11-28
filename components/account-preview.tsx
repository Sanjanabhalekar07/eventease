import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/session";

export async function AccountPreview({ mode }: { mode: "login" | "register" }) {
  await connection();
  const user = await getCurrentUser();
  if (user) redirect("/profile");
  const isLogin = mode === "login";
  return <main className="account-page"><SiteHeader user={user} /><section className="account-card"><p className="eyebrow section-eyebrow">YOUR NEXT CHAPTER</p><h1>{isLogin ? "Welcome back." : "Come on in."}</h1><p>{isLogin ? "Log in to see your bookings and keep your plans together." : "Create an account to save your spot at something good."}</p><AuthForm mode={mode} /></section></main>;
}
