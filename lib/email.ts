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
