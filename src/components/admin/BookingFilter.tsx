"use client";

import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

type Props = { items: { key: string; name: string }[]; itemKey: string; status: string; q: string };

/** Choosing an event shows its bookings right away. */
export default function BookingFilter({ items, itemKey, status, q }: Props) {
  return (
    <form className={styles.filter}>
      <input type="hidden" name="status" value={status} />
      <label className={styles.field}>Event or trip
        <select name="item" defaultValue={itemKey} onChange={({ target }) => target.form?.requestSubmit()}>
          <option value="">All events and trips</option>
          {items.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <label className={styles.field}>Find someone<input type="search" name="q" defaultValue={q} maxLength={80} placeholder="Name, number or booking ID" /></label>
      <Button type="submit" variant="ghost">Search</Button>
    </form>
  );
}
