import "server-only";
import { connection } from "next/server";
import { events as sampleEvents, type EventItem } from "@/lib/events";
import { eventDateInIndia } from "@/lib/events";
import { connectToDatabase } from "@/lib/db";
import Event from "@/models/Event";

const styleByCategory: Record<string, { palette: string; icon: string }> = {
  music: { palette: "violet", icon: "✳" },
  "food & drink": { palette: "green", icon: "◒" },
  arts: { palette: "pink", icon: "▰" },
  wellness: { palette: "blue", icon: "☼" },
  community: { palette: "peach", icon: "✿" },
  workshop: { palette: "yellow", icon: "◉" },
};

function presentEvent(event: {
  _id: unknown; title: string; description?: string; category: string; date: Date; time?: string; location: string; price: number; imageUrl?: string; totalSeats?: number; availableSeats?: number; cancellationCutoffHours?: number;
}): EventItem {
  const style = styleByCategory[event.category.toLowerCase()] ?? { palette: "violet", icon: "✳" };
  const timeValue = event.time ?? "18:00";
  const [hour = "18", minute = "00"] = timeValue.split(":");
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, Number(hour), Number(minute)));
  return {
    id: String(event._id), title: event.title, category: event.category,
    date: eventDateInIndia(event.date), time, timeValue, location: event.location,
    price: event.price, description: event.description, imageUrl: event.imageUrl,
    totalSeats: event.totalSeats, availableSeats: event.availableSeats, cancellationCutoffHours: event.cancellationCutoffHours, ...style,
  };
}

export async function getUpcomingEvents(): Promise<EventItem[]> {
  await connection();
  if (!process.env.MONGODB_URI) return sampleEvents;
  await connectToDatabase();
  const documents = await Event.find({ date: { $gte: new Date() } })
    .sort({ date: 1 }).limit(100).select("title description category date time location price imageUrl totalSeats availableSeats cancellationCutoffHours").lean();
  return documents.map(presentEvent);
}

export async function getEventById(id: string): Promise<EventItem | null> {
  await connection();
  if (!process.env.MONGODB_URI) return sampleEvents.find((event) => event.id === id) ?? null;
  await connectToDatabase();
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const document = await Event.findById(id).select("title description category date time location price imageUrl totalSeats availableSeats cancellationCutoffHours").lean();
  return document ? presentEvent(document) : null;
}
