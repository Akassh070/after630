import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { homeFor } from "@/lib/admin/home";

export const metadata: Metadata = { title: "Admin" };

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function AdminHomePage() {
  const { db } = await requireOwner();
  const { todo, coming, today, drafts } = await homeFor(db);
  return <>
    <h1>Today</h1>
    <section className={styles.group}>
      <h2>Needs you</h2>
      {todo.length === 0 && <p className={styles.hint}>Nothing right now.</p>}
      <ul className={styles.cards}>
        {todo.map(({ href, title, text }) => <li key={href}><Link href={href} className={styles.card}><strong>{title}</strong><span>{text}</span></Link></li>)}
      </ul>
    </section>
    <section className={styles.group}>
      <h2>Coming up</h2>
      {coming.length === 0 && <p className={styles.hint}>No event or trip date is on the website. Make one under Events or Trips.</p>}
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
      <h2>Not published yet</h2>
      <ul className={styles.cards}>
        {drafts.map(({ href, title, live }) => <li key={href}><Link href={href} className={styles.card}><strong>{title}</strong><span>{live ? "Has changes that aren’t on the website" : "Draft"}</span></Link></li>)}
      </ul>
    </section>}
  </>;
}
