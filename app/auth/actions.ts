"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import { clearSession, setSession } from "@/lib/session";
import User from "@/models/User";

export type AuthState = { error?: string; success?: boolean };

function configurationMessage(error: unknown) {
  if (error instanceof Error && error.message.startsWith("Set MONGODB_URI")) return "Database setup is incomplete. Set MONGODB_URI in .env.local and restart the development server.";
  if (error instanceof Error && error.message.startsWith("Set AUTH_SECRET")) return "Session setup is incomplete. Set AUTH_SECRET in .env.local and restart the development server.";
  if (error && typeof error === "object" && "name" in error && ["MongooseServerSelectionError", "MongoServerSelectionError"].includes(String(error.name))) return "Could not connect to MongoDB. Check that the database is running and MONGODB_URI in .env.local is correct.";
  return null;
}

export async function registerAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (name.length < 2 || name.length > 80) return { error: "Enter a name between 2 and 80 characters." };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) return { error: "Use a password between 8 and 72 bytes." };

  try {
    await connectToDatabase();
    const user = await User.create({ name, email, passwordHash: await hash(password, 12) });
    await setSession(String(user._id));
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return { error: "An account with that email already exists." };
    const message = configurationMessage(error);
    if (message) return { error: message };
    throw error;
  }
  return { success: true };
}

export async function loginAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password || email.length > 254 || password.length > 72) return { error: "Enter your email and password." };

  try {
    await connectToDatabase();
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await compare(password, user.passwordHash))) return { error: "Email or password is incorrect." };
    await setSession(String(user._id));
  } catch (error) {
    const message = configurationMessage(error);
    if (message) return { error: message };
    throw error;
  }
  return { success: true };
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}
