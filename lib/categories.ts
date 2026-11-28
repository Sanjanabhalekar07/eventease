import "server-only";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Category from "@/models/Category";
import Event from "@/models/Event";

const DEFAULT_CATEGORIES = ["Arts", "Community", "Food & drink", "Music", "Wellness", "Workshop"];

export function categoryKey(name: string) {
  return name.trim().toLocaleLowerCase("en");
}

export async function getEventCategories() {
  await connection();
  await connectToDatabase();
  const existingEventCategories = await Event.distinct("category");
  const categoriesExist = (await Category.countDocuments()) > 0;
  const names = [...new Set([...(categoriesExist ? [] : DEFAULT_CATEGORIES), ...existingEventCategories.map((name) => String(name).trim()).filter(Boolean)])];

  for (const name of names) {
    const key = categoryKey(name);
    const existing = await Category.findOne({ key }).select("name").lean();
    if (existing) {
      if (existing.name !== name) await Event.updateMany({ category: name }, { $set: { category: existing.name } });
      continue;
    }
    try {
      await Category.create({ name, key });
    } catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
      const canonical = await Category.findOne({ key }).select("name").lean();
      if (canonical && canonical.name !== name) await Event.updateMany({ category: name }, { $set: { category: canonical.name } });
    }
  }

  return Category.find().sort({ name: 1 }).select("_id name").lean();
}
