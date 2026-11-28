import { Suspense } from "react";
import { AccountPreview } from "@/components/account-preview";

export default function RegisterPage() {
  return <Suspense fallback={<main className="account-page"><div className="page-wrap loading-panel">Loading your account...</div></main>}><AccountPreview mode="register" /></Suspense>;
}
