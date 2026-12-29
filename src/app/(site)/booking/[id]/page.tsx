import type { Metadata } from "next";
import BookingStatus from "@/components/booking/BookingStatus";
import { getSite } from "@/lib/site/repository";

// The address opens the booking: keep it out of search and out of the Referer header.
export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Where Cashfree sends people after payment. */
export default async function BookingResultPage({ params }: { params: Promise<{ id: string }> }) {
  return <BookingStatus id={(await params).id} whatsappNumber={(await getSite()).whatsappNumber} />;
}
