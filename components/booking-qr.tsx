import { createBookingQr } from "@/lib/qr-code";

export function BookingQr({ bookingCode }: { bookingCode: string }) {
  const matrix = createBookingQr(bookingCode);
  const path = matrix.flatMap((row, y) => row.flatMap((dark, x) => dark ? [`M${x},${y}h1v1h-1z`] : [])).join("");
  return <div className="booking-qr-wrap"><svg className="booking-qr" viewBox="-4 -4 29 29" role="img" aria-label={`QR ticket for booking ${bookingCode}`} shapeRendering="crispEdges"><rect x="-4" y="-4" width="29" height="29" fill="#fff"/><path d={path} fill="#171817"/></svg><p>Show this code to the event organizer</p></div>;
}
