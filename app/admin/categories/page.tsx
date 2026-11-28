import Link from "next/link";
import { Suspense } from "react";
import { connectToDatabase } from "@/lib/db";
import { getEventCategories } from "@/lib/categories";
import Event from "@/models/Event";
import { AdminCategoryManager, type AdminCategoryItem } from "@/components/admin-category-manager";

export default function AdminCategoriesPage() {
  return <Suspense fallback={<main className="page-wrap loading-panel">Loading categories...</main>}><CategoryContent /></Suspense>;
}

async function CategoryContent() {
  const documents = await getEventCategories();
  await connectToDatabase();
  const counts = await Event.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const countByName = new Map(counts.map((item) => [item._id, item.count]));
  const categories: AdminCategoryItem[] = documents.map((category) => ({
    id: String(category._id),
    name: category.name,
    eventCount: countByName.get(category.name) ?? 0,
  }));

  return <main className="page-wrap admin-content">
    <div className="admin-heading"><div><p className="eyebrow section-eyebrow">ORGANIZER DASHBOARD</p><h1>Event categories</h1><p>Add, rename, or remove categories used by event listings.</p></div><Link className="text-link" href="/admin/events">Back to events</Link></div>
    <AdminCategoryManager categories={categories} />
  </main>;
}
