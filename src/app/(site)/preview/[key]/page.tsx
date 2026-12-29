import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventView from "@/components/events/EventView";
import TripView from "@/components/trip/TripView";
import styles from "@/components/admin/admin.module.css";
import { getDb } from "@/lib/db";
import { finishEvent } from "@/lib/events/form";
import { isOver, missingDetails } from "@/lib/events/status";
import { eventStore } from "@/lib/events/store";
import { finishTrip } from "@/lib/trips/form";
import { tripStore } from "@/lib/trips/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** How an event or trip will look once it's published. Opens for anyone with the link, so it can be shared before then. */
export default async function PreviewPage({ params }: { params: Promise<{ key: string }> }) {
  const db = await getDb();
  const { key } = await params;
  const [eventDoc, tripDoc] = db ? await Promise.all([eventStore.getPreview(db, key), tripStore.getPreview(db, key)]) : [];
  if (eventDoc) {
    const event = finishEvent(eventDoc.draft);
    // The page can't be drawn without these.
    return page([
      ...(event.cover.src ? [] : ["cover photo"]),
      ...(event.startsAt || isOver(event) ? [] : ["date"]),
      ...missingDetails(event).filter((name) => ["start time", "end time", "venue", "price"].includes(name)),
    ], () => <EventView event={event} />);
  }
  if (tripDoc) {
    const trip = finishTrip(tripDoc.draft);
    return page([
      ...(trip.place ? [] : ["place"]),
      ...(trip.departures.every(({ localDate }) => localDate) ? [] : ["start day of every date"]),
    ], () => <TripView trip={trip} />);
  }
  notFound();
}

const page = (missing: string[], draw: () => React.ReactNode) => <>
  <p className={styles.previewNote} role="status">
    <strong>Preview.</strong>{" "}
    {missing.length > 0 ? `Add this first to see the page: ${missing.join(", ")}.` : "This isn’t the public page. “Pay online” starts working once it’s published."}
  </p>
  {missing.length === 0 && draw()}
</>;
