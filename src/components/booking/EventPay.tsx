"use client";

import Button from "@/components/ui/Button";
import { useSeatsLeft } from "./useSeatsLeft";
import styles from "./booking.module.css";

const query = (slug: string) => `kind=event&slug=${encodeURIComponent(slug)}`;

/** "Pay online" for an event. Goes away when online seats run out; WhatsApp stays next to it. */
export function EventPayButton({ slug, fullWidth }: { slug: string; fullWidth?: boolean }) {
  const seatsLeft = useSeatsLeft(query(slug));
  if (seatsLeft === null || seatsLeft === 0) return null;
  return <Button href={`/events/${slug}/book`} fullWidth={fullWidth}>Pay online</Button>;
}

/** Who can book and how many seats are left. */
export function EventPayNote({ slug, minAge, maxAge }: { slug: string; minAge: number; maxAge: number }) {
  const seatsLeft = useSeatsLeft(query(slug));
  return (
    <p className={styles.note} aria-live="polite">
      <strong>Ages {minAge} to {maxAge} only.</strong>{" "}
      {seatsLeft === undefined ? "" : seatsLeft === null ? "Message us on WhatsApp to book." : seatsLeftText(seatsLeft)}
    </p>
  );
}

export function seatsLeftText(seatsLeft: number): string {
  if (seatsLeft === 0) return "Online seats are full. Ask us on WhatsApp.";
  return `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left online.`;
}
