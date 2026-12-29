import type { Metadata } from "next";
import { Suspense } from "react";
import TripsHero from "@/components/trips/TripsHero";
import TripExplorer from "@/components/trips/TripExplorer";
import { getPublicTrips } from "@/lib/trips/repository";

const hasTrips = getPublicTrips().length > 0;

export const metadata: Metadata = {
  title: hasTrips ? "Upcoming Group Trips for Solo Travellers" : "Group Trips",
  description: hasTrips
    ? "See upcoming After630 group trips with dates, prices, full itineraries and inclusions. Small groups, solo-friendly, ages 20–40. Book any departure on WhatsApp."
    : "No After630 trip is open right now. We’re starting with community evenings in Ahmedabad, then short trips nearby.",
  alternates: { canonical: "/trips" },
};

export default function TripsPage() {
  const trips = getPublicTrips();

  return (
    <>
      <TripsHero tripCount={trips.length} />
      {trips.length > 0 && (
        <Suspense fallback={<div style={{ minHeight: 400 }} aria-hidden="true" />}>
          <TripExplorer trips={trips} />
        </Suspense>
      )}
    </>
  );
}
