import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BookingPage from "@/components/booking/BookingPage";
import { getSite } from "@/lib/site/repository";
import { parseSelection, resolveItem } from "@/lib/payments/items";
import { formatDepartureDate } from "@/lib/trips/availability";
import { getTripBySlug } from "@/lib/trips/repository";
import { buildTripEnquiryMessage, buildWaLink, shortDestination } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Book your seat", robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TripBookingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const trip = await getTripBySlug(slug);
  if (!trip) notFound();
  const selection = parseSelection({ kind: "trip", slug, departureId: query.departure, originCity: query.city, packageId: query.package });
  const item = selection && (await resolveItem(selection));
  if (!item || selection.kind !== "trip") redirect(`/trips/${slug}#book`);
  const departure = trip.departures.find(({ id }) => id === selection.departureId)!;
  return (
    <BookingPage
      crumbs={[{ label: "Home", href: "/" }, { label: "Trips", href: "/trips" }, { label: trip.title, href: item.path }]}
      item={item}
      selection={selection}
      seats={Math.floor(Number(query.seats)) || 1}
      whatsappHref={buildWaLink((await getSite()).whatsappNumber, buildTripEnquiryMessage({
        tripTitle: trip.title,
        destination: shortDestination(trip.destinations),
        departureDate: formatDepartureDate(departure.localDate, departure.endDate),
        originCity: selection.originCity,
      }))}
    />
  );
}
