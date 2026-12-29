import TripHeader from "./TripHeader";
import Gallery from "./Gallery";
import Overview from "./Overview";
import RealMoments from "./RealMoments";
import Itinerary from "./Itinerary";
import Inclusions from "./Inclusions";
import Logistics from "./Logistics";
import TripFaq from "./TripFaq";
import EnquirySection from "./EnquirySection";
import RelatedTrips from "./RelatedTrips";
import Refunds from "./Refunds";
import TripCommunity from "./TripCommunity";
import EndCta from "./EndCta";
import TrackViewContent from "@/components/analytics/TrackViewContent";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbSchema, faqSchema, tripSchema } from "@/lib/structured-data";
import { getRelatedTrips } from "@/lib/trips/repository";
import { getEnquiryMode } from "@/lib/trips/availability";
import { getSite } from "@/lib/site/repository";
import type { Trip } from "@/lib/trips/types";
import styles from "./trip.module.css";

// Each section component returns null when its data is missing, so the subnav
// only links to sections that will actually render — no dead anchors.
function getSubnav(trip: Trip, isOpen: boolean) {
  return [
    { href: "#overview", label: "About", show: true },
    { href: "#itinerary", label: "Plan", show: (trip.itinerary?.length ?? 0) > 0 },
    {
      href: "#inclusions",
      label: "Included",
      show: (trip.inclusions?.length ?? 0) > 0 || (trip.exclusions?.length ?? 0) > 0,
    },
    { href: "#logistics", label: "Pickup", show: (trip.travelStay?.length ?? 0) > 0 },
    { href: "#refunds", label: "Refunds", show: isOpen },
    { href: "#trip-faq", label: "FAQs", show: (trip.faq?.length ?? 0) > 0 },
  ].filter((item) => item.show);
}

/** One trip's page. The admin panel's preview shows the same thing. */
export default async function TripView({ trip }: { trip: Trip }) {
  const related = await getRelatedTrips(trip, 3);
  const mode = getEnquiryMode(trip);
  const isOpen = mode === "enquire" || mode === "scheduled";
  const subnav = getSubnav(trip, isOpen);

  return (
    <>
      <div className="container">
        <TripHeader trip={trip} />
        <Gallery images={trip.images} fallbackSrc={trip.fallbackImage} />

        <div className={styles.bodyLayout} style={{ paddingBottom: 64 }}>
          {/* Booking first in the HTML: on phones it sits right under the photos,
              on wider screens the grid places it in the right-hand column. */}
          <EnquirySection trip={trip} whatsappNumber={(await getSite()).whatsappNumber} />
          <div className={styles.tripContent}>
            {subnav.length > 1 && (
              <nav className={styles.subnav} aria-label="Trip sections">
                {subnav.map((item) => (
                  <a key={item.href} href={item.href}>
                    {item.label}
                  </a>
                ))}
              </nav>
            )}
            <Overview trip={trip} />
            <Itinerary days={trip.itinerary ?? []} brochure={trip.brochure} />
            <Inclusions trip={trip} />
            <RealMoments videos={trip.videos ?? []} />
            <Logistics trip={trip} />
            {isOpen && <TripCommunity />}
            {isOpen && <Refunds policyUrl={trip.policyUrls?.cancellation} />}
            <TripFaq faq={trip.faq ?? []} />
          </div>
        </div>
      </div>

      <JsonLd
        data={[
          tripSchema(trip),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Trips", path: "/trips" },
            { name: trip.title, path: `/trips/${trip.slug}` },
          ]),
          ...(trip.faq && trip.faq.length > 0 ? [faqSchema(trip.faq)] : []),
        ]}
      />
      <TrackViewContent id={trip.slug} name={trip.title} category={trip.category} />
      <RelatedTrips trips={related} />
      {/* An open trip ends on its own enquiry, not a second, generic call to action. */}
      {!isOpen && <EndCta />}
    </>
  );
}
