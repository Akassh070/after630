import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import TripView from "@/components/trip/TripView";
import { shareImage } from "@/lib/images";
import { getMovedTrip, getPublicTrips, getTripBySlug } from "@/lib/trips/repository";

type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() {
  return (await getPublicTrips()).map(({ slug }) => ({ slug }));
}

/** The trip at this link. Old ads and shared links go on to the new link, or to the list when it isn't running. */
async function findTrip({ params }: Props) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (trip) return trip;
  // Not a permanent redirect: the trip may be published again.
  const moved = await getMovedTrip(slug);
  if (moved) redirect(moved);
  notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const trip = await findTrip(props);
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

export default async function TripDetailPage(props: Props) {
  return <TripView trip={await findTrip(props)} />;
}
