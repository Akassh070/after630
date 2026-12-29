import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventEditor from "@/components/admin/EventEditor";
import { requireOwner } from "@/lib/admin/auth";
import { draftProps } from "@/lib/admin/draft-props";
import { eventStore } from "@/lib/events/store";

export const metadata: Metadata = { title: "Edit event" };

export default async function EventAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireOwner();
  const doc = await eventStore.get(db, (await params).id);
  if (!doc) notFound();
  return (
    <EventEditor
      key={doc.rev}
      {...await draftProps(db, eventStore, doc)}
      liveStatus={doc.live?.status ?? null}
    />
  );
}
