import type { Metadata } from "next";
import Link from "next/link";
import NewContentForm from "@/components/admin/NewContentForm";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { formatDepartureDate, isTripOver, tripStatus } from "@/lib/trips/availability";
import { TRIP_STATUSES } from "@/lib/trips/form";
import { tripStore, type TripDoc } from "@/lib/trips/store";

export const metadata: Metadata = { title: "Trips" };

const when = ({ draft: { departures } }: TripDoc) => departures.filter(({ localDate }) => localDate).map(({ localDate, endDate }) => formatDepartureDate(localDate, endDate)).join(", ") || "No dates yet";
const statusName = (doc: TripDoc) => {
  const status = tripStatus(doc.live!);
  return status === "cancelled" ? "Cancelled" : TRIP_STATUSES.find(([value]) => value === status)?.[1].replace(/ \(.*/, "");
};

export default async function TripsAdminPage() {
  const { db } = await requireOwner();
  const docs = await tripStore.list(db);
  const counts = new Map(await Promise.all(docs.map(async (doc) => [doc._id, await tripStore.counts(db, doc)] as const)));
  const groups: [string, TripDoc[]][] = [
    ["On the website", docs.filter(({ live }) => live && !isTripOver(live))],
    ["Not on the website yet", docs.filter(({ live, archived }) => !live && !archived)],
    ["Over", docs.filter(({ live }) => live && isTripOver(live))],
    ["Put away", docs.filter(({ archived }) => archived)],
  ];
  return <>
    <h1>Trips</h1>
    <p className={styles.hint}>Tap a trip to change it, see its page or put it on the website.</p>
    {groups.filter(([name, items]) => items.length > 0 || name === "On the website").map(([name, items]) => (
      <section key={name} className={styles.group}>
        <h2>{name}</h2>
        {items.length === 0 && <p className={styles.hint}>No trip is on the website. Open one below and put it on the website, or make a new one.</p>}
        <ul className={styles.cards}>
          {items.map((doc) => (
            <li key={doc._id}>
              <Link href={`/admin/trips/${doc._id}`} className={styles.card}>
                <strong>{doc.draft.title || "Untitled trip"}</strong>
                <span>{when(doc)}</span>
                <span className={styles.tags}>
                  <b className={doc.live ? styles.good : styles.plain}>{doc.live ? statusName(doc) : "Not finished"}</b>
                  {doc.live && doc.changed && <b className={styles.warn}>Changes not on the website yet</b>}
                  {counts.get(doc._id)!.seats > 0 && <b className={styles.plain}>{counts.get(doc._id)!.seats} seats taken</b>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ))}
    <NewContentForm kind="trip" earlier={docs.filter(({ archived }) => !archived).slice(0, 3).map(({ _id, draft }) => ({ id: _id, title: draft.title || "Untitled trip" }))} />
  </>;
}
