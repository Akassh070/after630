import type { Metadata } from "next";
import BookingForm from "@/components/admin/BookingForm";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { PAY_METHODS } from "@/lib/payments/bookings";
import { bookingChoices } from "../choices";

export const metadata: Metadata = { title: "Add a booking" };

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ item?: string | string[] }> }) {
  const { db } = await requireOwner();
  const { item } = await searchParams;
  const choices = await bookingChoices(db);
  const initial = choices.find(({ value }) => value.startsWith(`${item}|`)) ?? (choices.length === 1 ? choices[0] : undefined);
  return <>
    <h1>Add a WhatsApp booking</h1>
    <p className={styles.hint}>For someone who paid you directly, by UPI or cash. The website then shows fewer seats left, so nobody gets the same seat.</p>
    {choices.length > 0 ? <BookingForm choices={choices} methods={PAY_METHODS} initial={initial?.value ?? ""} /> : <p>There’s no upcoming event or trip on the website. Put one on the website first.</p>}
  </>;
}
