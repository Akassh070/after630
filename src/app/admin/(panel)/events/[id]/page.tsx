import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventEditor from "@/components/admin/EventEditor";
import { requireOwner } from "@/lib/admin/auth";
import { cleanEvent } from "@/lib/events/form";
import { bookingCounts, getEventDoc, listVersions } from "@/lib/events/store";

export const metadata: Metadata = { title: "Edit event" };

export default async function EventAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireOwner();
  const doc = await getEventDoc(db, (await params).id);
  if (!doc) notFound();
  const [counts, versions] = await Promise.all([bookingCounts(db, (doc.live ?? doc.draft).slug), listVersions(db, doc._id)]);
  return (
    <EventEditor
      key={doc.rev}
      id={doc._id}
      rev={doc.rev}
      // Older events may miss whole parts of the form.
      draft={cleanEvent(doc._id, doc.draft)}
      liveSlug={doc.live?.slug ?? null}
      liveStatus={doc.live?.status ?? null}
      changed={doc.changed}
      archived={doc.archived}
      wasPublished={Boolean(doc.publishedAt)}
      previewKey={doc.previewKey}
      bookings={counts}
      versions={versions.map(({ _id, at, by }) => ({ id: _id, by, at: at.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) }))}
    />
  );
}
