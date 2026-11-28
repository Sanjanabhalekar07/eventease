"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Event from "@/models/Event";
import Booking from "@/models/Booking";
import Category from "@/models/Category";
import { categoryKey } from "@/lib/categories";

export type EventFormState = { error?: string };

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (user.role !== "admin") redirect("/profile");
  return user;
}

function readEvent(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const priceInput = formData.get("price");
  const price = priceInput === null || priceInput === "" ? Number.NaN : Number(priceInput);
  const totalSeats = Number(formData.get("totalSeats"));
  const cutoffInput = formData.get("cancellationCutoffHours");
  const cancellationCutoffHours = cutoffInput === null || cutoffInput === "" ? Number.NaN : Number(cutoffInput);
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  if (title.length < 3 || title.length > 140) return { error: "Title must be between 3 and 140 characters." };
  if (description.length < 10 || description.length > 5000) return { error: "Description must be between 10 and 5,000 characters." };
  if (!category || category.length > 60) return { error: "Choose a category." };
  if (location.length < 2 || location.length > 180) return { error: "Enter a valid event location." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Choose a valid event date." };
  const [year, month, day] = date.split("-").map(Number);
  const parsedDate = new Date(year, month - 1, day);
  if (parsedDate.getFullYear() !== year || parsedDate.getMonth() !== month - 1 || parsedDate.getDate() !== day) return { error: "Choose a valid event date." };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: "Choose a valid start time." };
  if (!Number.isInteger(price)) return { error: "Ticket price must be a whole amount in rupees." };
  if (!Number.isFinite(price) || price < 0 || price > 1000000) return { error: "Ticket price must be between ₹0 and ₹10,00,000." };
  if (!Number.isInteger(totalSeats) || totalSeats < 1 || totalSeats > 100000) return { error: "Total seats must be between 1 and 100,000." };
  if (!Number.isInteger(cancellationCutoffHours) || cancellationCutoffHours < 0 || cancellationCutoffHours > 8760) return { error: "Cancellation cutoff must be from 0 hours to one year." };
  if (imageUrl) {
    const isLocalUpload = /^\/uploads\/[a-f\d-]{36}\.(?:jpg|png|webp|gif)$/i.test(imageUrl);
    if (!isLocalUpload) {
      try { if (!["http:", "https:"].includes(new URL(imageUrl).protocol)) throw new Error(); }
      catch { return { error: "Poster URL must be a valid HTTP or HTTPS URL." }; }
    }
  }
  return { value: { title, description, category, location, date: new Date(`${date}T${time}:00+05:30`), time, price, totalSeats, cancellationCutoffHours, imageUrl } };
}

export async function createEventAction(_previous: EventFormState, formData: FormData): Promise<EventFormState> {
  const admin = await requireAdmin();
  const parsed = readEvent(formData);
  if ("error" in parsed) return { error: parsed.error };
  await connectToDatabase();
  const category = await Category.findOne({ key: categoryKey(parsed.value.category) }).select("name").lean();
  if (!category) return { error: "Choose a category from the category manager." };
  await Event.create({ ...parsed.value, category: category.name, availableSeats: parsed.value.totalSeats, createdBy: admin.id });
  revalidatePath("/"); revalidatePath("/events"); revalidatePath("/admin/events");
  redirect("/admin/events");
}

export async function updateEventAction(_previous: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireAdmin();
  const id = String(formData.get("eventId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(id)) return { error: "That event could not be found." };
  const parsed = readEvent(formData);
  if ("error" in parsed) return { error: parsed.error };
  await connectToDatabase();
  const category = await Category.findOne({ key: categoryKey(parsed.value.category) }).select("name").lean();
  if (!category) return { error: "Choose a category from the category manager." };
  const event = await Event.findById(id);
  if (!event) return { error: "That event could not be found." };
  const sold = event.totalSeats - event.availableSeats;
  if (parsed.value.totalSeats < sold) return { error: `At least ${sold} seats are already sold. Total capacity cannot be lower than that.` };
  Object.assign(event, parsed.value, { category: category.name, availableSeats: parsed.value.totalSeats - sold });
  await event.save();
  revalidatePath("/"); revalidatePath("/events"); revalidatePath(`/events/${id}`); revalidatePath("/admin/events");
  redirect("/admin/events");
}

export async function deleteEventAction(_previous: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireAdmin();
  const id = String(formData.get("eventId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(id)) return { error: "That event could not be found." };
  await connectToDatabase();
  if (await Booking.exists({ eventId: id })) return { error: "This event has bookings, so it cannot be deleted. You can edit it to mark it as cancelled instead." };
  await Event.findByIdAndDelete(id);
  revalidatePath("/"); revalidatePath("/events"); revalidatePath("/admin/events");
  redirect("/admin/events");
}
