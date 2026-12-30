import type { Metadata } from "next";
import NewContentForm from "@/components/admin/NewContentForm";
import look from "@/components/admin/home.module.css";
import { Meter, PageHead, PhotoCard } from "@/components/admin/Look";
import Button from "@/components/ui/Button";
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
    ["Past or cancelled", docs.filter(({ live }) => live && isOver(live))],
    ["Put away", docs.filter(({ archived }) => archived)],
  ];
  return <>
    <PageHead title="Events" text="Tap an event to change it, see its page or put it on the website."><Button href="#new">New event</Button></PageHead>
    {groups.filter(([name, items]) => items.length > 0 || name.startsWith("Coming up")).map(([name, items]) => (
      <section key={name} className={styles.group}>
        <h2>{name}</h2>
        {items.length === 0 && <p className={styles.hint}>No event is on the website. Make a new one below.</p>}
        <ul className={look.photoCards}>
          {items.map((doc) => {
            const { seats, paid } = counts.get(doc._id)!;
            const total = doc.live?.onlineBooking?.seats ?? doc.live?.capacity;
            return (
              <li key={doc._id}>
                <PhotoCard href={`/admin/events/${doc._id}`} photo={doc.draft.cover} title={doc.draft.title || "Untitled event"} text={when(doc)}>
                  <span className={styles.tags}>
                    <b className={!doc.live ? styles.plain : doc.live.status === "Cancelled" ? styles.warn : styles.good}>{doc.live ? eventStatus(doc.live) === "Coming soon" ? "On the website" : eventStatus(doc.live) : "Not finished"}</b>
                    {doc.live && doc.changed && <b className={styles.warn}>Changes not on the website yet</b>}
                  </span>
                  {(doc.live?.onlineBooking || paid > 0) && <Meter taken={seats} capacity={total} />}
                </PhotoCard>
              </li>
            );
          })}
        </ul>
      </section>
    ))}
    <NewContentForm kind="event" earlier={docs.filter(({ publishedAt }) => publishedAt).slice(0, 3).map(({ _id, draft }) => ({ id: _id, title: draft.title }))} />
  </>;
}
