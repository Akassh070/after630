import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TripEditor from "@/components/admin/TripEditor";
import { requireOwner } from "@/lib/admin/auth";
import { draftProps } from "@/lib/admin/draft-props";
import { departureKey } from "@/lib/payments/items";
import { seatsSold } from "@/lib/payments/seats";
import { tripStore } from "@/lib/trips/store";

export const metadata: Metadata = { title: "Edit trip" };

export default async function TripAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireOwner();
  const doc = await tripStore.get(db, (await params).id);
  if (!doc) notFound();
  const prefix = departureKey((doc.live ?? doc.draft).slug, "");
  const booked = Object.fromEntries(await Promise.all((await tripStore.bookedKeys(db, doc)).map(async (key) => [key.slice(prefix.length), await seatsSold(db, key)] as const)));
  return <TripEditor key={doc.rev} {...await draftProps(db, tripStore, doc)} liveTrip={doc.live && { status: doc.live.status, departures: doc.live.departures }} booked={booked} />;
}
