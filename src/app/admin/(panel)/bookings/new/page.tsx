import type { Metadata } from "next";
import BookingForm from "@/components/admin/BookingForm";
import look from "@/components/admin/home.module.css";
import { PageHead } from "@/components/admin/Look";
import Button from "@/components/ui/Button";
import { requireOwner } from "@/lib/admin/auth";
import { PAY_METHODS } from "@/lib/payments/bookings";
import { bookingChoices } from "../choices";

export const metadata: Metadata = { title: "Add a booking" };

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ item?: string | string[] }> }) {
  const { db } = await requireOwner();
  const { item } = await searchParams;
  const choices = await bookingChoices(db);
  const initial = choices.find(({ value }) => value.startsWith(`${item}|`)) ?? (choices.length === 1 ? choices[0] : undefined);
  return <div className={look.narrow}>
    <PageHead title="Add a WhatsApp booking" back={["/admin/bookings", "All bookings"]} text="For someone who paid you directly, by UPI or cash. The website then shows fewer seats left, so nobody gets the same seat." />
    {choices.length > 0 ? <BookingForm choices={choices} methods={PAY_METHODS} initial={initial?.value ?? ""} /> : <section className={look.empty}><h2>First you need an event</h2><p>There’s no upcoming event or trip on the website. Put one on the website, then add the booking here.</p><div className={look.buttons}><Button href="/admin/events#new">Make an event</Button><Button href="/admin/trips#new" variant="ghost">Make a trip</Button></div></section>}
  </div>;
}
