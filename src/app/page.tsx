import type { Metadata } from "next";
import { UpcomingEvents } from "@/components/events/UpcomingEvents";
import LastGathering from "@/components/events/LastGathering";
import Announcement from "@/components/home/Announcement";
import Hero from "@/components/home/Hero";
import HomeFaq from "@/components/home/HomeFaq";
import HowItWorks from "@/components/home/HowItWorks";
import NextTrip from "@/components/home/NextTrip";
import { siteCopy } from "@/content/site";
import { getFeaturedTrips } from "@/lib/trips/repository";

export const metadata: Metadata = {
  // The root page shares the layout's segment, so the title template doesn't
  // apply here: this string is the full <title>.
  title: "Storytelling Evenings & Community Events in Ahmedabad — After630",
  description:
    "Meet new people in Ahmedabad over stories, games and chai. Come alone or with a friend. After630 hosts community evenings, with short group trips to follow.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const trips = getFeaturedTrips();

  return (
    <>
      <Hero />
      <LastGathering />
      <UpcomingEvents home />
      <HowItWorks />
      {/* Appears by itself once a trip is published. Until then, say what's planned. */}
      <NextTrip trips={trips} />
      <Announcement {...(trips[0]?.announcement ?? siteCopy.plan)} />
      <HomeFaq />
    </>
  );
}
