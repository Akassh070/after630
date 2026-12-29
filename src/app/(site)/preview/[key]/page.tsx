import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventView from "@/components/events/EventView";
import styles from "@/components/admin/admin.module.css";
import { getDb } from "@/lib/db";
import { finishEvent } from "@/lib/events/form";
import { isOver, missingDetails } from "@/lib/events/status";
import { getPreviewDoc } from "@/lib/events/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** How an event will look once it's published. Opens for anyone with the link, so it can be shared before then. */
export default async function PreviewPage({ params }: { params: Promise<{ key: string }> }) {
  const db = await getDb();
  const doc = db && (await getPreviewDoc(db, (await params).key));
  if (!doc) notFound();
  const event = finishEvent(doc.draft);
  // The page can't be drawn without these.
  const missing = [
    ...(event.cover.src ? [] : ["cover photo"]),
    ...(event.startsAt || isOver(event) ? [] : ["date"]),
    ...missingDetails(event).filter((name) => ["start time", "end time", "venue", "price"].includes(name)),
  ];
  return <>
    <p className={styles.previewNote} role="status">
      <strong>Preview.</strong>{" "}
      {missing.length > 0 ? `Add this first to see the page: ${missing.join(", ")}.` : "This isn’t the public page. “Pay online” starts working once it’s published."}
    </p>
    {missing.length === 0 && <EventView event={event} />}
  </>;
}
