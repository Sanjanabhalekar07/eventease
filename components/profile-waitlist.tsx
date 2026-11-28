import Link from "next/link";
import { formatEventDate } from "@/lib/events";
import { leaveWaitlistAction } from "@/app/events/waitlist-actions";

export type ProfileWaitlistItem = { id: string; eventId: string; title: string; date: Date; tickets: number; createdAt: Date };

export function ProfileWaitlist({ entries }: { entries: ProfileWaitlistItem[] }) {
  if (entries.length === 0) return null;
  return <section className="profile-waitlist"><div><h2>Your waitlists</h2><p>These events are sold out. Check their pages again if seats open up.</p></div><div className="profile-waitlist-list">{entries.map((entry) => <div className="profile-waitlist-item" key={entry.id}><div><Link href={`/events/${entry.eventId}`}>{entry.title}</Link><small>{formatEventDate(entry.date)} · {entry.tickets} {entry.tickets === 1 ? "ticket" : "tickets"}</small></div><form action={leaveWaitlistAction}><input type="hidden" name="entryId" value={entry.id} /><button className="table-action" type="submit">Leave waitlist</button></form></div>)}</div></section>;
}
