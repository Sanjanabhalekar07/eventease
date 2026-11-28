import { createAttendeePdf } from "@/lib/attendee-pdf";
import { connectToDatabase } from "@/lib/db";
import { formatEventDate } from "@/lib/events";
import { getCurrentUser } from "@/lib/session";
import Booking from "@/models/Booking";
import Event from "@/models/Event";

export async function GET(_request: Request, context: RouteContext<"/admin/events/[id]/bookings/export/pdf">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const { id } = await context.params;
  if (!/^[a-f\d]{24}$/i.test(id)) return new Response("Not found", { status: 404 });

  await connectToDatabase();
  const event = await Event.findById(id).select("title date").lean();
  if (!event) return new Response("Not found", { status: 404 });
  const bookings = await Booking.find({ eventId: id }).sort({ createdAt: -1 }).populate("userId", "name email").lean();
  const rows = bookings.map((booking) => {
    const attendee = booking.userId as unknown as { name?: string; email?: string } | null;
    return [
      booking.bookingCode,
      attendee?.name ?? "Deleted account",
      attendee?.email ?? "",
      String(booking.tickets),
      booking.totalPrice.toFixed(2),
      booking.status,
      booking.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    ] as [string, string, string, string, string, string, string];
  });
  const pdf = createAttendeePdf(event.title, formatEventDate(event.date), rows);
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="eventease-attendees-${id}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
