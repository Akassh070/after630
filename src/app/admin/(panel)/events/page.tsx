import type { Metadata } from "next";
import Link from "next/link";
import NewContentForm from "@/components/admin/NewContentForm";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { eventStore, listEvents, type EventDoc } from "@/lib/events/store";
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
  const counts = new Map(await Promise.all(docs.map(async (doc) => [doc._id, await eventStore.counts(db, doc)] as const)));
  const groups: [string, EventDoc[]][] = [
    ["Coming up, on the website", docs.filter(({ live }) => live && !isOver(live)).reverse()],
    ["Not on the website yet", docs.filter(({ live, archived }) => !live && !archived)],
    ["Past", docs.filter(({ live }) => live && isOver(live))],
    ["Put away", docs.filter(({ archived }) => archived)],
  ];
  return <>
    <h1>Events</h1>
    <p className={styles.hint}>Tap an event to change it, see its page or put it on the website.</p>
    {groups.filter(([name, items]) => items.length > 0 || name.startsWith("Coming up")).map(([name, items]) => (
      <section key={name} className={styles.group}>
        <h2>{name}</h2>
        {items.length === 0 && <p className={styles.hint}>No event is on the website. Make a new one below.</p>}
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
                    <b className={doc.live ? styles.good : styles.plain}>{doc.live ? eventStatus(doc.live) === "Coming soon" ? "On the website" : eventStatus(doc.live) : "Not finished"}</b>
                    {doc.live && doc.changed && <b className={styles.warn}>Changes not on the website yet</b>}
                    {(doc.live?.onlineBooking || paid > 0) && <b className={styles.plain}>{seats}{total ? ` of ${total}` : ""} seats taken</b>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    ))}
    <NewContentForm kind="event" earlier={docs.filter(({ publishedAt }) => publishedAt).slice(0, 3).map(({ _id, draft }) => ({ id: _id, title: draft.title }))} />
  </>;
}
