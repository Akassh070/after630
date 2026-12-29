import type { Metadata } from "next";
import { UpcomingEvents } from "@/components/events/UpcomingEvents";
import LastGathering from "@/components/events/LastGathering";
import NotDating from "@/components/events/NotDating";
import Announcement from "@/components/home/Announcement";
import Hero from "@/components/home/Hero";
import HomeFaq from "@/components/home/HomeFaq";
import HowItWorks from "@/components/home/HowItWorks";
import NextTrip from "@/components/home/NextTrip";
import TravelPlan from "@/components/home/TravelPlan";
import { getFeaturedTrips } from "@/lib/trips/repository";

export const metadata: Metadata = {
  // The root page shares the layout's segment, so the title template doesn't
  // apply here: this string is the full <title>.
  title: "Meet New People in Ahmedabad Over Stories | After630",
  description:
    "Storytelling evenings in Ahmedabad for working professionals. Come alone, join a small group, write a story together. Not a dating event.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const trips = getFeaturedTrips();

  return (
    <>
      <Hero trip={trips[0]} />
      <LastGathering />
      <NotDating />
      <UpcomingEvents home />
      {/* Travel gets the same space as events. The trip appears by itself once it's published. */}
      {trips.length > 0 ? <NextTrip trips={trips} /> : <TravelPlan />}
      <HowItWorks />
      {trips[0]?.announcement && <Announcement {...trips[0].announcement} />}
      <HomeFaq />
    </>
  );
}
