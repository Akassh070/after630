import type { Metadata } from "next";
import Link from "next/link";
import GuestList, { type GuestRow } from "@/components/admin/GuestList";
import styles from "@/components/admin/admin.module.css";
import { requireStaff } from "@/lib/admin/auth";
import { bookingsIn, guestsOf } from "@/lib/payments/bookings";
import { listAdminItems } from "@/lib/payments/items";
import { recentDay } from "@/lib/payments/manage";

export const metadata: Metadata = { title: "Guest list" };

export default async function GuestsAdminPage({ searchParams }: { searchParams: Promise<{ item?: string | string[] }> }) {
  const { db, session } = await requireStaff();
  const { item: wanted } = await searchParams;
  const items = (await listAdminItems()).filter(({ cancelled }) => !cancelled);
  // Evenings end after midnight sometimes, so the last two days stay in the list.
  const recent = recentDay();
  const current = items.filter(({ lastDay }) => lastDay >= recent);
  const item = (session.role === "owner" ? items : current).find(({ key }) => key === wanted) ?? (current.length === 1 ? current[0] : undefined);
  if (!item) return <>
    <h1>Guest list</h1>
    {current.length > 0 && <p className={styles.hint}>Choose the event. Then tick people as they come in.</p>}
    {current.length === 0 && <p className={styles.hint}>No event or trip is coming up.</p>}
    <ul className={styles.cards}>
      {current.map(({ key, title, detail }) => <li key={key}><Link href={`/admin/guests?item=${encodeURIComponent(key)}`} className={styles.card}><strong>{title}</strong><span>{detail}</span></Link></li>)}
    </ul>
  </>;

  const bookings = await bookingsIn(db).find({ itemKey: item.key, status: "paid" }).toArray();
  const guests: GuestRow[] = bookings
    .flatMap((booking) => guestsOf(booking).map(({ name, age, cancelled, arrival }, index) => ({ code: booking.code, index, name, age, arrival: arrival ?? null, cancelled })))
    .filter(({ cancelled }) => !cancelled)
    .map(({ code, index, name, age, arrival }) => ({ code, index, name, age, arrival }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return <>
    <div className={styles.top}>
      <h1>{item.title}</h1>
      <p>{item.detail}</p>
      <p className={styles.tags}>
        <b className={styles.good}>{guests.filter(({ arrival }) => arrival === "arrived").length} of {guests.length} here</b>
        {item.ages && <b className={styles.plain}>Ages {item.ages.min} to {item.ages.max}</b>}
        {current.length > 1 && <Link href="/admin/guests" className={styles.noPrint}>Other lists</Link>}
      </p>
      {item.ages && <p className={styles.hint}>Check everyone’s ID. Outside the age limit there’s no entry and no refund for that seat.</p>}
    </div>
    <GuestList guests={guests} />
  </>;
}
