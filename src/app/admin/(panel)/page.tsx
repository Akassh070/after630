import type { Metadata } from "next";
import Link from "next/link";
import Icon, { type IconName } from "@/components/admin/icons";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { homeFor } from "@/lib/admin/home";

export const metadata: Metadata = { title: "Admin" };

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const SHORTCUTS: [string, string, string, IconName][] = [
  ["/admin/bookings/new", "Add a booking", "Someone paid you on WhatsApp", "add"],
  ["/admin/guests", "Guest list", "Tick who has come", "guests"],
  ["/admin/events#new", "New event", "Or copy the last one", "events"],
  ["/admin/trips#new", "New trip", "Or copy an earlier one", "trips"],
];

export default async function AdminHomePage() {
  const { db, session } = await requireOwner();
  const { todo, coming, today, drafts } = await homeFor(db);
  return <>
    <div className={styles.top}><h1>Hello, {session.user[0].toUpperCase() + session.user.slice(1)}</h1><p className={styles.hint}>What do you want to do?</p></div>
    <ul className={styles.shortcuts}>
      {SHORTCUTS.map(([href, name, text, icon]) => <li key={href}><Link href={href}><Icon name={icon} /><strong>{name}</strong><span>{text}</span></Link></li>)}
    </ul>
    <section className={styles.group}>
      <h2>Needs you</h2>
      {todo.length === 0 && <p className={styles.hint}>All done. Nothing is waiting for you.</p>}
      <ul className={styles.cards}>
        {todo.map(({ href, title, text }) => <li key={href}><Link href={href} className={`${styles.card} ${styles.alert}`}><strong>{title}</strong><span>{text}</span></Link></li>)}
      </ul>
    </section>
    <section className={styles.group}>
      <h2>Coming up</h2>
      {coming.length === 0 && <p className={styles.hint}>No event or trip is on the website right now.</p>}
      <ul className={styles.cards}>
        {coming.map(({ key, title, detail, capacity, taken }) => (
          <li key={key}>
            <Link href={`/admin/bookings?item=${encodeURIComponent(key)}`} className={styles.card}>
              <strong>{title}</strong>
              <span>{detail}</span>
              <span className={styles.tags}>
                <b className={styles.plain}>{count(taken, "seat")} taken</b>
                {capacity !== undefined && <b className={capacity > taken ? styles.good : styles.warn}>{capacity > taken ? `${capacity - taken} left` : "Full"}</b>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
    <section className={styles.group}>
      <h2>Booked today</h2>
      {today.length === 0 ? <p className={styles.hint}>No bookings yet today.</p> : <p>{count(today.length, "booking")}, {count(today.reduce((sum, { seats }) => sum + seats, 0), "seat")}</p>}
      <ul className={styles.cards}>
        {today.map(({ id, name, title, seats }) => <li key={id}><Link href={`/admin/bookings/${id}`} className={styles.card}><strong>{name}</strong><span>{title} · {count(seats, "seat")}</span></Link></li>)}
      </ul>
    </section>
    {drafts.length > 0 && <section className={styles.group}>
      <h2>Not finished yet</h2>
      <ul className={styles.cards}>
        {drafts.map(({ href, title, live }) => <li key={href}><Link href={href} className={styles.card}><strong>{title}</strong><span>{live ? "Has changes that aren’t on the website yet" : "Not on the website yet"}</span></Link></li>)}
      </ul>
    </section>}
  </>;
}
