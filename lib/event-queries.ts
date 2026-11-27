import "server-only";
import { events as sampleEvents, type EventItem } from "@/lib/events";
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
  _id: unknown; title: string; category: string; date: Date; time?: string; location: string; price: number;
}): EventItem {
  const style = styleByCategory[event.category.toLowerCase()] ?? { palette: "violet", icon: "✳" };
  return {
    id: String(event._id), title: event.title, category: event.category,
    date: event.date.toISOString().slice(0, 10), time: event.time ?? "6:00 PM", location: event.location,
    price: event.price, ...style,
  };
}

export async function getUpcomingEvents(): Promise<EventItem[]> {
  if (!process.env.MONGODB_URI) return sampleEvents;
  await connectToDatabase();
  const documents = await Event.find({ date: { $gte: new Date() } })
    .sort({ date: 1 }).limit(100).select("title category date time location price").lean();
  return documents.map(presentEvent);
}

export async function getEventById(id: string): Promise<EventItem | null> {
  if (!process.env.MONGODB_URI) return sampleEvents.find((event) => event.id === id) ?? null;
  await connectToDatabase();
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const document = await Event.findById(id).select("title category date time location price").lean();
  return document ? presentEvent(document) : null;
}
