import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import TripHeader from "@/components/trip/TripHeader";
import Gallery from "@/components/trip/Gallery";
import Overview from "@/components/trip/Overview";
import RealMoments from "@/components/trip/RealMoments";
import Itinerary from "@/components/trip/Itinerary";
import Inclusions from "@/components/trip/Inclusions";
import Logistics from "@/components/trip/Logistics";
import TripFaq from "@/components/trip/TripFaq";
import EnquirySection from "@/components/trip/EnquirySection";
import RelatedTrips from "@/components/trip/RelatedTrips";
import Refunds from "@/components/trip/Refunds";
import TripCommunity from "@/components/trip/TripCommunity";
import EndCta from "@/components/trip/EndCta";
import TrackViewContent from "@/components/analytics/TrackViewContent";
import JsonLd from "@/components/seo/JsonLd";
import { shareImage } from "@/lib/images";
import { breadcrumbSchema, faqSchema, tripSchema } from "@/lib/structured-data";
import { getAllSlugs, getRelatedTrips, getTripBySlug } from "@/lib/trips/repository";
import { getEnquiryMode } from "@/lib/trips/availability";
import { siteConfig } from "@/lib/config";
import type { Trip } from "@/lib/trips/types";
import styles from "@/components/trip/trip.module.css";

const RETIRED_SLUG = "15-strangers-and-stories";

export function generateStaticParams() {
  const slugs = getAllSlugs();
  // The called-off trip keeps a page so its old ads and shared links go to
  // /trips. (A static export also needs at least one route here.)
  return [...new Set([...slugs, RETIRED_SLUG])].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const trip = getTripBySlug(slug);
  if (!trip) return { title: "Trip not found" };
  const title = trip.seoTitle ?? trip.title;
  const description = trip.seoDescription ?? trip.blurb;
  const sharePhoto = trip.images[0];
  return {
    title,
    description,
    alternates: { canonical: `/trips/${trip.slug}` },
    // A real trip photo instead of the site-wide logo when the link is shared
    // on WhatsApp/Instagram. Repeating title/description here keeps them from
    // falling back to the root layout's generic values.
    openGraph: {
      siteName: "After630",
      type: "website",
      title: `${title} — After630`,
      description,
      url: `/trips/${trip.slug}`,
      ...(sharePhoto ? { images: [shareImage(sharePhoto)] } : {}),
    },
    ...(sharePhoto
      ? { twitter: { card: "summary_large_image" as const, images: [shareImage(sharePhoto).url] } }
      : {}),
  };
}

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

export default async function TripDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const trip = getTripBySlug(slug);
  // Works on any host; public/_redirects does the same with a real 302 on Cloudflare.
  if (!trip && slug === RETIRED_SLUG) redirect("/trips");
  if (!trip) notFound();

  const related = getRelatedTrips(trip, 3);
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
          <EnquirySection trip={trip} whatsappNumber={siteConfig.whatsappNumber} />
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
