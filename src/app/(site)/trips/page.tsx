import type { Metadata } from "next";
import { Suspense } from "react";
import TripsHero from "@/components/trips/TripsHero";
import TripsPlan from "@/components/trips/TripsPlan";
import TripExplorer from "@/components/trips/TripExplorer";
import { getPublicTrips } from "@/lib/trips/repository";

const hasTrips = getPublicTrips().length > 0;

export const metadata: Metadata = {
  title: hasTrips ? "Upcoming Group Trips for Solo Travellers" : "Group Trips With People You’ve Met",
  description: hasTrips
    ? "See dates, prices and the day-by-day plan for After630 group trips. Come alone or with friends. Ask on WhatsApp, or pay online where it’s offered."
    : "Group trips for solo travellers, starting with people you’ve met in Ahmedabad. No trip is open right now. See the plan and hear about the first one.",
  alternates: { canonical: "/trips" },
};

export default function TripsPage() {
  const trips = getPublicTrips();

  return (
    <>
      <TripsHero tripCount={trips.length} />
      {trips.length === 0 ? <TripsPlan /> : (
        <Suspense fallback={<div style={{ minHeight: 400 }} aria-hidden="true" />}>
          <TripExplorer trips={trips} />
        </Suspense>
      )}
    </>
  );
}
