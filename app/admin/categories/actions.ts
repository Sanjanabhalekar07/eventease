"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import { categoryKey } from "@/lib/categories";
import { getCurrentUser } from "@/lib/session";
import Category from "@/models/Category";
import Event from "@/models/Event";

export type CategoryActionState = { error?: string; success?: string };

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (user.role !== "admin") redirect("/profile");
}

function readName(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 60) return { error: "Category name must be between 1 and 60 characters." };
  return { name, key: categoryKey(name) };
}

function refreshCategoryPages() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/events");
  revalidatePath("/admin/events/new");
  revalidatePath("/events");
  revalidatePath("/");
}

export async function addCategoryAction(_previous: CategoryActionState, formData: FormData): Promise<CategoryActionState> {
  await requireAdmin();
  const parsed = readName(formData);
  if ("error" in parsed) return { error: parsed.error };
  await connectToDatabase();
  try {
    await Category.create(parsed);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return { error: "That category already exists." };
    throw error;
  }
  refreshCategoryPages();
  return { success: "Category added." };
}

export async function renameCategoryAction(_previous: CategoryActionState, formData: FormData): Promise<CategoryActionState> {
  await requireAdmin();
  const id = String(formData.get("categoryId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(id)) return { error: "That category could not be found." };
  const parsed = readName(formData);
  if ("error" in parsed) return { error: parsed.error };
  await connectToDatabase();
  const category = await Category.findById(id).select("name key");
  if (!category) return { error: "That category could not be found." };
  const duplicate = await Category.exists({ key: parsed.key, _id: { $ne: category._id } });
  if (duplicate) return { error: "That category already exists." };

  const previousName = category.name;
  try {
    // Keep this compatible with standalone MongoDB instances, which do not support transactions.
    // Update event references first, then the unique category record.
    await Event.updateMany({ category: previousName }, { $set: { category: parsed.name } });
    const update = await Category.updateOne(
      { _id: category._id, key: category.key },
      { $set: { name: parsed.name, key: parsed.key } },
    );
    if (update.matchedCount === 0) throw new Error("That category changed while you were editing it. Refresh and try again.");
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("That category changed while")) return { error: error.message };
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return { error: "That category already exists." };
    throw error;
  }
  refreshCategoryPages();
  return { success: "Category updated." };
}

export async function deleteCategoryAction(_previous: CategoryActionState, formData: FormData): Promise<CategoryActionState> {
  await requireAdmin();
  const id = String(formData.get("categoryId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(id)) return { error: "That category could not be found." };
  await connectToDatabase();
  const category = await Category.findById(id).select("name").lean();
  if (!category) return { error: "That category could not be found." };
  if (await Event.exists({ category: category.name })) return { error: "This category is used by an event. Move those events to another category before deleting it." };
  if (await Category.countDocuments() <= 1) return { error: "Keep at least one event category." };
  await Category.deleteOne({ _id: id });
  refreshCategoryPages();
  return { success: "Category deleted." };
}
