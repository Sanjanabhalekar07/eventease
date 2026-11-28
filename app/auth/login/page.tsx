import { Suspense } from "react";
import { AccountPreview } from "@/components/account-preview";

export default function LoginPage() {
  return <Suspense fallback={<main className="account-page"><div className="page-wrap loading-panel">Loading your account...</div></main>}><AccountPreview mode="login" /></Suspense>;
}
