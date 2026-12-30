import type { Metadata } from "next";
import GuestList, { type GuestRow } from "@/components/admin/GuestList";
import look from "@/components/admin/home.module.css";
import { countdown, Meter, PageHead, PhotoCard } from "@/components/admin/Look";
import styles from "@/components/admin/admin.module.css";
import { requireStaff } from "@/lib/admin/auth";
import { bookingsIn, guestsOf } from "@/lib/payments/bookings";
import { listAdminItems } from "@/lib/payments/items";
import { daysBetween, recentDay, todayInIndia } from "@/lib/payments/manage";

export const metadata: Metadata = { title: "Guest list" };

export default async function GuestsAdminPage({ searchParams }: { searchParams: Promise<{ item?: string | string[] }> }) {
  const { db, session } = await requireStaff();
  const { item: wanted } = await searchParams;
  const items = (await listAdminItems()).filter(({ cancelled }) => !cancelled);
  // Evenings end after midnight sometimes, so the last two days stay in the list.
  const [recent, today] = [recentDay(), todayInIndia()];
  const current = items.filter(({ lastDay }) => lastDay >= recent);
  const item = (session.role === "owner" ? items : current).find(({ key }) => key === wanted) ?? (current.length === 1 ? current[0] : undefined);
  if (!item) return <>
    <PageHead title="Guest list" text="For the day itself. Choose the event, then tick people as they come in." />
    {current.length === 0 && <section className={look.empty}><h2>Nothing is coming up yet</h2><p>When an event or trip is on the website, its guest list shows up here.</p></section>}
    <ul className={look.photoCards}>
      {current.map(({ key, title, detail, photo, firstDay, lastDay }) => (
        <li key={key}><PhotoCard href={`/admin/guests?item=${encodeURIComponent(key)}`} photo={photo} title={title} text={detail}>
          <span className={styles.tags}><b className={firstDay <= today && lastDay >= today ? styles.good : styles.plain}>{lastDay < today ? "Just over" : countdown(daysBetween(today, firstDay))}</b></span>
        </PhotoCard></li>
      ))}
    </ul>
  </>;

  const bookings = await bookingsIn(db).find({ itemKey: item.key, status: "paid" }).toArray();
  const guests: GuestRow[] = bookings
    .flatMap((booking) => guestsOf(booking).map(({ name, age, cancelled, arrival }, index) => ({ code: booking.code, index, name, age, arrival: arrival ?? null, cancelled })))
    .filter(({ cancelled }) => !cancelled)
    .map(({ code, index, name, age, arrival }) => ({ code, index, name, age, arrival }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const here = guests.filter(({ arrival }) => arrival === "arrived").length;
  return <>
    <div className={styles.top}>
      <PageHead title={item.title} text={item.detail} back={current.length > 1 ? ["/admin/guests", "Other guest lists"] : undefined} />
      {guests.length > 0 && <section className={styles.box}>
        <Meter taken={here} capacity={guests.length} text={`${here} of ${guests.length} here`} end={guests.length - here > 0 ? `${guests.length - here} to come` : "Everyone is here"} />
      </section>}
      {item.ages && <p className={styles.hint}><strong>Ages {item.ages.min} to {item.ages.max}.</strong> Check everyone’s ID. Outside the age limit there’s no entry and no refund for that seat.</p>}
    </div>
    <GuestList guests={guests} />
  </>;
}
