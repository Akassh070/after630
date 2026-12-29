import type { Metadata } from "next";
import { Suspense } from "react";
import TripsHero from "@/components/trips/TripsHero";
import TripsPlan from "@/components/trips/TripsPlan";
import TripCard from "@/components/trips/TripCard";
import TripExplorer from "@/components/trips/TripExplorer";
import styles from "@/components/trips/trips.module.css";
import { tripStatus } from "@/lib/trips/availability";
import { getOpenTrips, getPublicTrips } from "@/lib/trips/repository";

export async function generateMetadata(): Promise<Metadata> {
  const hasTrips = (await getOpenTrips()).length > 0;
  return {
    title: hasTrips ? "Upcoming Group Trips for Solo Travellers" : "Group Trips With People You’ve Met",
    description: hasTrips
      ? "See dates, prices and the day-by-day plan for After630 group trips. Come alone or with friends. Ask on WhatsApp, or pay online where it’s offered."
      : "Group trips for solo travellers, starting with people you’ve met in Ahmedabad. No trip is open right now. See the plan and hear about the first one.",
    alternates: { canonical: "/trips" },
  };
}

export default async function TripsPage() {
  const trips = await getOpenTrips();
  const past = (await getPublicTrips()).filter((trip) => tripStatus(trip) === "completed").reverse();

  return (
    <>
      <TripsHero tripCount={trips.length} />
      {trips.length === 0 ? <TripsPlan /> : (
        <Suspense fallback={<div style={{ minHeight: 400 }} aria-hidden="true" />}>
          <TripExplorer trips={trips} />
        </Suspense>
      )}
      {past.length > 0 && <section className="container" style={{ paddingBottom: 80 }}>
        <h2 className="sectionTitle" style={{ marginBottom: 24 }}>Trips we’ve done</h2>
        <div className={styles.tripGrid}>{past.map((trip) => <TripCard key={trip.id} trip={trip} />)}</div>
      </section>}
    </>
  );
}
