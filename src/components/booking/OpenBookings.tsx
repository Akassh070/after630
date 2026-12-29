"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { forgetBooking, myBookings } from "./myBookings";
import styles from "./booking.module.css";

type Mine = { id: string; code: string; state: "unpaid" | "checking" | "done" };

/**
 * Leads people back to a booking they made in this browser. Phones often close
 * the tab while the UPI app is open.
 */
export default function OpenBookings({ path }: { path: string }) {
  const [bookings, setBookings] = useState<Mine[]>([]);
  useEffect(() => {
    let current = true;
    Promise.all(myBookings(path).map(async (id): Promise<Mine | null> => {
      try {
        const response = await fetch(`/api/payments/status?booking=${encodeURIComponent(id)}`);
        const body = await response.json();
        if (response.status === 404 || body.state === "expired") forgetBooking(path, id);
        if (!response.ok || body.state === "expired" || (body.state === "not_completed" && !body.retry)) return null;
        return { id, code: body.code, state: body.state === "not_completed" ? "unpaid" : body.state === "checking" ? "checking" : "done" };
      } catch {
        return null;
      }
    })).then((found) => { if (current) setBookings(found.filter((booking) => booking !== null)); });
    return () => { current = false; };
  }, [path]);

  return bookings.map(({ id, code, state }) => (
    <p key={id} className={styles.mine}>
      {state === "done" ? <>You have a booking here (<span className={styles.mineCode}>{code}</span>).</> : state === "checking" ? "Your payment is still being checked. Please don’t pay again."
        : "You started a booking here but haven’t paid yet."}{" "}
      <Link href={`/booking/${id}`}>{state === "unpaid" ? "Finish your payment" : "See your booking"}</Link>
    </p>
  ));
}
