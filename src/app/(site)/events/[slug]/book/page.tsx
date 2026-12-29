import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BookingPage from "@/components/booking/BookingPage";
import { getSite } from "@/lib/site/repository";
import { getEvent } from "@/lib/events/repository";
import { resolveItem } from "@/lib/payments/items";
import { buildEventEnquiryMessage, buildWaLink } from "@/lib/whatsapp";

// Whether booking is open depends on the time, so this is never prerendered.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Book your seat", robots: { index: false, follow: false } };

export default async function EventBookingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  const selection = { kind: "event", slug } as const;
  const item = await resolveItem(selection);
  if (!item) redirect(`/events/${slug}`);
  return (
    <BookingPage
      crumbs={[{ label: "Home", href: "/" }, { label: "Community", href: "/events" }, { label: event.title, href: item.path }]}
      item={item}
      selection={selection}
      whatsappHref={buildWaLink((await getSite()).whatsappNumber, buildEventEnquiryMessage(event.title))}
    />
  );
}
