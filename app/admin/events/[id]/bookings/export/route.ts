import { connectToDatabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Booking from "@/models/Booking";

function csvCell(value: string | number) {
  let text = String(value);
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(_request: Request, context: RouteContext<"/admin/events/[id]/bookings/export">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const { id } = await context.params;
  if (!/^[a-f\d]{24}$/i.test(id)) return new Response("Not found", { status: 404 });

  await connectToDatabase();
  const bookings = await Booking.find({ eventId: id }).sort({ createdAt: -1 }).populate("userId", "name email").lean();
  const lines = [
    ["Booking code", "Attendee name", "Email", "Tickets", "Total price (INR)", "Status", "Booked at (IST)"].map(csvCell).join(","),
    ...bookings.map((booking) => {
      const attendee = booking.userId as unknown as { name?: string; email?: string } | null;
      return [
        booking.bookingCode,
        attendee?.name ?? "Deleted account",
        attendee?.email ?? "",
        booking.tickets,
        booking.totalPrice,
        booking.status,
        booking.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      ].map(csvCell).join(",");
    }),
  ];
  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="eventease-attendees-${id}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
