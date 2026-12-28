import type { Metadata } from "next";
import { UpcomingEvents } from "@/components/events/UpcomingEvents";
import LastGathering from "@/components/events/LastGathering";
import Hero from "@/components/home/Hero";
import UpcomingTrips from "@/components/home/UpcomingTrips";
import Manifesto from "@/components/home/Manifesto";
import ExperienceGrid from "@/components/home/ExperienceGrid";
import HowItWorks from "@/components/home/HowItWorks";
import Story from "@/components/home/Story";
import HomeFaq from "@/components/home/HomeFaq";
import ClosingCta from "@/components/home/ClosingCta";
import { getFeaturedTrips } from "@/lib/trips/repository";

export const metadata: Metadata = {
  // The root page shares the layout's segment, so the title template doesn't
  // apply here: this string is the full <title>.
  title: "Group Trips & Community Events in India — After630",
  description:
    "Explore group trips, storytelling evenings and local gatherings across India with After630.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const trips = getFeaturedTrips();

  return (
    <>
      <Hero />
      <UpcomingTrips trips={trips} />
      <UpcomingEvents home />
      <LastGathering />
      <Manifesto />
      <ExperienceGrid />
      <HowItWorks />
      <Story />
      <HomeFaq />
      <ClosingCta />
    </>
  );
}
