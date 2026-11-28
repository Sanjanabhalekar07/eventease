"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Event from "@/models/Event";
import WaitlistEntry from "@/models/WaitlistEntry";

export type WaitlistFormState = { error?: string; success?: string };

export async function joinWaitlistAction(_previous: WaitlistFormState, formData: FormData): Promise<WaitlistFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const eventId = String(formData.get("eventId") ?? "");
  const tickets = Number(formData.get("tickets"));
  if (!/^[a-f\d]{24}$/i.test(eventId)) return { error: "This event is unavailable." };
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > 8) return { error: "Choose between 1 and 8 tickets." };

  await connectToDatabase();
  const event = await Event.findOne({ _id: eventId, date: { $gt: new Date() } }).select("availableSeats").lean();
  if (!event) return { error: "Ticket sales for this event have closed." };
  if (event.availableSeats > 0) return { error: "Seats have opened up. Refresh this page to book directly." };
  await WaitlistEntry.findOneAndUpdate(
    { eventId, userId: user.id },
    { $set: { tickets, status: "waiting", createdAt: new Date() }, $setOnInsert: { eventId, userId: user.id }, $unset: { notifiedAt: "" } },
    { upsert: true, runValidators: true },
  );
  revalidatePath("/profile");
  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/admin/events/${eventId}/bookings`);
  return { success: "You’re on the waitlist. Check this event again if seats become available." };
}

export async function leaveWaitlistAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  const entryId = String(formData.get("entryId") ?? "");
  if (!/^[a-f\d]{24}$/i.test(entryId)) return;
  await connectToDatabase();
  const entry = await WaitlistEntry.findOneAndUpdate({ _id: entryId, userId: user.id, status: "waiting" }, { $set: { status: "left" } }).select("eventId");
  revalidatePath("/profile");
  if (entry) revalidatePath(`/admin/events/${entry.eventId}/bookings`);
}
