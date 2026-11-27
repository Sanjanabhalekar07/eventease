"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import User from "@/models/User";

export type ProfileFormState = { error?: string };

export async function updateProfileAction(_previous: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/auth/login");

  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "Name must be between 2 and 80 characters." };
  if (avatarUrl && !/^\/uploads\/avatars\/[a-f\d-]{36}\.(?:jpg|png|webp|gif)$/i.test(avatarUrl)) {
    return { error: "Choose a valid uploaded avatar image." };
  }

  await connectToDatabase();
  await User.findByIdAndUpdate(currentUser.id, { $set: { name, avatarUrl } }, { runValidators: true });
  revalidatePath("/profile");
  redirect("/profile");
}
