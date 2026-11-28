import "server-only";

export async function sendBookingConfirmationEmail(details: {
  to: string; name: string; eventTitle: string; eventDate: string; location: string;
  tickets: number; totalPrice: string; bookingCode: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  if (!apiKey || !from) return;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [details.to],
      subject: `Your booking is confirmed: ${details.eventTitle}`,
      text: [
        `Hi ${details.name},`,
        "",
        `Your Eventease booking for ${details.eventTitle} is confirmed.`,
        `When: ${details.eventDate}`,
        `Where: ${details.location}`,
        `Tickets: ${details.tickets}`,
        `Total: ${details.totalPrice}`,
        `Booking code: ${details.bookingCode}`,
        "",
        "View your booking in your Eventease profile.",
      ].join("\n"),
    }),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
}

export async function sendWaitlistAvailabilityEmail(details: {
  to: string; name: string; eventTitle: string; eventDate: string; location: string; eventId: string; availableSeats: number;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  if (!apiKey || !from) return false;
  const appUrl = process.env.APP_URL?.replace(/\/$/, "");
  const eventUrl = appUrl ? `${appUrl}/events/${details.eventId}` : undefined;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [details.to],
      subject: `Seats are available: ${details.eventTitle}`,
      text: [
        `Hi ${details.name},`,
        "",
        `Seats have reopened for ${details.eventTitle}. There ${details.availableSeats === 1 ? "is" : "are"} currently ${details.availableSeats} ${details.availableSeats === 1 ? "seat" : "seats"} available.`,
        `When: ${details.eventDate}`,
        `Where: ${details.location}`,
        "",
        "Waitlist entries do not reserve seats. Booking is first come, first served.",
        eventUrl ? `Book here: ${eventUrl}` : "Open Eventease and visit this event to book.",
      ].join("\n"),
    }),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}.`);
  return true;
}
