import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export function AccountPreview({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  return <main className="account-page"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><section className="account-card"><p className="eyebrow section-eyebrow">YOUR NEXT CHAPTER</p><h1>{isLogin ? "Welcome back." : "Come on in."}</h1><p>{isLogin ? "Log in to see your bookings and keep your plans together." : "Create an account to save your spot at something good."}</p><AuthForm mode={mode} /></section></main>;
}
