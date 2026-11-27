import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";

const COOKIE_NAME = "eventease_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("Set AUTH_SECRET to a random value of at least 32 characters.");
  return value;
}

function signature(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(userId: string) {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + SESSION_SECONDS}`;
  return `${payload}.${signature(payload)}`;
}

export function verifySessionToken(token: string) {
  const [userId, expiry, suppliedSignature, extra] = token.split(".");
  if (!userId || !expiry || !suppliedSignature || extra || !/^\d+$/.test(expiry)) return null;
  if (Number(expiry) <= Math.floor(Date.now() / 1000)) return null;
  const expected = Buffer.from(signature(`${userId}.${expiry}`));
  const supplied = Buffer.from(suppliedSignature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  return userId;
}

export async function setSession(userId: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, createSessionToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  let userId: string | null = null;
  try { userId = verifySessionToken(token); } catch { return null; }
  if (!userId) return null;
  await connectToDatabase();
  const user = await User.findById(userId).select("name email role avatarUrl").lean();
  if (!user) return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role as "user" | "admin", avatarUrl: user.avatarUrl ?? "" };
}
