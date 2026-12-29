import type { Metadata } from "next";
import Link from "next/link";
import NewEventForm from "@/components/admin/NewEventForm";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { bookingCounts, listEvents, type EventDoc } from "@/lib/events/store";
import { eventStatus, isOver } from "@/lib/events/status";

export const metadata: Metadata = { title: "Events" };

function when({ draft: { startsAt } }: EventDoc) {
  if (!startsAt) return "No date yet";
  return new Date(startsAt).toLocaleString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
    ...(startsAt.includes("T") ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export default async function EventsAdminPage() {
  const { db } = await requireOwner();
  const docs = await listEvents(db);
  const counts = new Map(await Promise.all(docs.map(async (doc) => [doc._id, await bookingCounts(db, (doc.live ?? doc.draft).slug)] as const)));
  const groups: [string, EventDoc[]][] = [
    ["Coming up", docs.filter(({ live }) => live && !isOver(live)).reverse()],
    ["Not on the website", docs.filter(({ live, archived }) => !live && !archived)],
    ["Past", docs.filter(({ live }) => live && isOver(live))],
    ["Archived", docs.filter(({ archived }) => archived)],
  ];
  return <>
    <h1>Events</h1>
    <NewEventForm />
    {groups.filter(([name, items]) => items.length > 0 || name === "Coming up").map(([name, items]) => (
      <section key={name} className={styles.group}>
        <h2>{name}</h2>
        {items.length === 0 && <p className={styles.hint}>Nothing here. Make a new event above, or open a past one and copy it.</p>}
        <ul className={styles.cards}>
          {items.map((doc) => {
            const { seats, paid } = counts.get(doc._id)!;
            const total = doc.live?.onlineBooking?.seats ?? doc.live?.capacity;
            return (
              <li key={doc._id}>
                <Link href={`/admin/events/${doc._id}`} className={styles.card}>
                  <strong>{doc.draft.title || "Untitled event"}</strong>
                  <span>{when(doc)}</span>
                  <span className={styles.tags}>
                    <b className={doc.live ? styles.good : styles.plain}>{doc.live ? eventStatus(doc.live) === "Coming soon" ? "On the website" : eventStatus(doc.live) : "Draft"}</b>
                    {doc.live && doc.changed && <b className={styles.warn}>Unpublished changes</b>}
                    {(doc.live?.onlineBooking || paid > 0) && <b className={styles.plain}>{seats}{total ? ` of ${total}` : ""} seats taken</b>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    ))}
  </>;
}
