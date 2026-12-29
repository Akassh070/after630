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
    ["Not on the website", docs.filter(({ live, archived }) => !live && !archived)],
    ["Over", docs.filter(({ live }) => live && isTripOver(live))],
    ["Archived", docs.filter(({ archived }) => archived)],
  ];
  return <>
    <h1>Trips</h1>
    <NewContentForm kind="trip" />
    {groups.filter(([name, items]) => items.length > 0 || name === "On the website").map(([name, items]) => (
      <section key={name} className={styles.group}>
        <h2>{name}</h2>
        {items.length === 0 && <p className={styles.hint}>No trip is on the website. Make a new one above, or open a draft and publish it.</p>}
        <ul className={styles.cards}>
          {items.map((doc) => (
            <li key={doc._id}>
              <Link href={`/admin/trips/${doc._id}`} className={styles.card}>
                <strong>{doc.draft.title || "Untitled trip"}</strong>
                <span>{when(doc)}</span>
                <span className={styles.tags}>
                  <b className={doc.live ? styles.good : styles.plain}>{doc.live ? statusName(doc) : "Draft"}</b>
                  {doc.live && doc.changed && <b className={styles.warn}>Unpublished changes</b>}
                  {counts.get(doc._id)!.seats > 0 && <b className={styles.plain}>{counts.get(doc._id)!.seats} seats taken</b>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </>;
}
