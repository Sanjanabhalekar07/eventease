"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { loginAction, registerAction, type AuthState } from "@/app/auth/actions";

const initialState: AuthState = {};

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const [state, formAction, pending] = useActionState(isLogin ? loginAction : registerAction, initialState);
  useEffect(() => {
    if (state.success) window.location.assign("/profile");
  }, [state.success]);
  return <form className="account-form" action={formAction}>
    {!isLogin && <label>Name<input autoComplete="name" name="name" minLength={2} maxLength={80} required /></label>}
    <label>Email<input type="email" autoComplete="email" name="email" maxLength={254} required /></label>
    <label>Password<input type="password" autoComplete={isLogin ? "current-password" : "new-password"} name="password" minLength={8} required /></label>
    {state.error && <p className="form-error" role="alert">{state.error}</p>}
    <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Please wait…" : isLogin ? "Log in" : "Create account"}<span aria-hidden="true">↗</span></button>
    <div className="account-switch">{isLogin ? "New around here?" : "Already have an account?"} <Link href={isLogin ? "/auth/register" : "/auth/login"}>{isLogin ? "Create an account" : "Log in"}</Link></div>
  </form>;
}
