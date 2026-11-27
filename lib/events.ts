export type EventItem = {
  id: string;
  title: string;
  category: string;
  date: string;
  time: string;
  location: string;
  price: number;
  palette: string;
  icon: string;
  featured?: boolean;
  time?: string;
  timeValue?: string;
  description?: string;
  imageUrl?: string;
  totalSeats?: number;
  availableSeats?: number;
  cancellationCutoffHours?: number;
};

// Starter content for the discovery experience. Replace with database records
// when event persistence is introduced.
export const events: EventItem[] = [
  { id: "afterglow", title: "Afterglow: An Open Air", category: "Music", date: "2026-12-12", time: "6:00 PM", location: "Bangalore, Karnataka", price: 1499, palette: "violet", icon: "✳", featured: true },
  { id: "makers-market", title: "The Sunday Makers Market", category: "Community", date: "2026-12-06", time: "10:00 AM", location: "Mumbai, Maharashtra", price: 299, palette: "peach", icon: "✿" },
  { id: "table-stories", title: "Table Stories: Winter Edition", category: "Food & drink", date: "2026-12-19", time: "7:30 PM", location: "New Delhi, Delhi", price: 2200, palette: "green", icon: "◒" },
  { id: "slow-mornings", title: "Slow Mornings Club", category: "Wellness", date: "2026-12-08", time: "8:00 AM", location: "Pune, Maharashtra", price: 850, palette: "blue", icon: "☼" },
  { id: "indie-film", title: "Little Big Screen: Indie Film Night", category: "Arts", date: "2026-12-14", time: "7:00 PM", location: "Hyderabad, Telangana", price: 499, palette: "pink", icon: "▰" },
  { id: "ceramic-social", title: "Clay & Chai Social", category: "Workshop", date: "2026-12-20", time: "11:00 AM", location: "Bangalore, Karnataka", price: 1200, palette: "yellow", icon: "◉" },
];

export function formatEventDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);
}
