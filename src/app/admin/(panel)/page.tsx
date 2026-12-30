import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon, { type IconName } from "@/components/admin/icons";
import styles from "@/components/admin/home.module.css";
import { Avatar, countdown, Meter } from "@/components/admin/Look";
import Button from "@/components/ui/Button";
import { requireOwner } from "@/lib/admin/auth";
import { homeFor } from "@/lib/admin/home";
import { formatPriceINR } from "@/lib/trips/availability";

export const metadata: Metadata = { title: "Admin" };

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const rupees = (amount: number) => (amount === 0 ? "₹0" : formatPriceINR(amount));
const time = (at: Date) => at.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const bookingsOf = (key: string) => `/admin/bookings?item=${encodeURIComponent(key)}`;

const JOBS: [string, string, string, IconName][] = [
  ["/admin/bookings/new", "Add a booking", "Someone paid on WhatsApp", "add"],
  ["/admin/events#new", "New event", "Or copy the last one", "events"],
  ["/admin/trips#new", "New trip", "Or copy an earlier one", "trips"],
  ["/admin/website", "Change the website", "FAQs, number, texts", "website"],
];

export default async function AdminHomePage() {
  const { db, session } = await requireOwner();
  const { todo, coming, latest, month, drafts } = await homeFor(db);
  const [next, ...later] = coming;
  return <div className={styles.home}>
    <header className={styles.hello}>
      <h1>Hello, {session.user[0].toUpperCase() + session.user.slice(1)}</h1>
      <p>{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
    </header>

    {todo.length > 0 ? (
      <section className={styles.todo} aria-labelledby="todo">
        <h2 id="todo">{count(todo.length, "thing")} to do now</h2>
        <ul>
          {todo.map(({ href, title, text, action }) => <li key={href}><Link href={href}><span><strong>{title}</strong>{text}</span><b>{action}</b></Link></li>)}
        </ul>
      </section>
    ) : <p className={styles.clear}><Icon name="done" />All done. Nothing is waiting for you.</p>}

    {next ? (
      <section className={styles.next} aria-labelledby="next">
        {next.photo?.src && <div className={styles.photo}><Image src={next.photo.src} alt="" fill sizes="(max-width: 760px) 100vw, 380px" style={{ objectPosition: next.photo.position }} /></div>}
        <div className={styles.nextText}>
          <p className={styles.when}>Next up: {countdown(next.days).toLowerCase()}</p>
          <h2 id="next">{next.title}</h2>
          <p>{next.detail}</p>
          <Meter taken={next.taken} capacity={next.capacity} />
          <p className={styles.money}>{rupees(next.moneyIn)} <span>received so far</span></p>
          <div className={styles.buttons}>
            <Button href={`/admin/guests?item=${encodeURIComponent(next.key)}`}>Guest list</Button>
            <Button href={bookingsOf(next.key)} variant="ghost">See bookings</Button>
            {next.editHref && <Button href={next.editHref} variant="ghost">Change details</Button>}
          </div>
        </div>
      </section>
    ) : (
      <section className={styles.empty} aria-labelledby="next">
        <h2 id="next">Nothing is coming up yet</h2>
        <p>Make an event or a trip and put it on the website. Seats, bookings and money then show up here.</p>
        <div className={styles.buttons}>
          <Button href="/admin/events#new">Make an event</Button>
          <Button href="/admin/trips#new" variant="ghost">Make a trip</Button>
        </div>
      </section>
    )}

    <section aria-labelledby="jobs">
      <h2 id="jobs">What do you want to do?</h2>
      <ul className={styles.jobs}>
        {JOBS.map(([href, name, text, icon]) => <li key={href}><Link href={href}><Icon name={icon} /><span><strong>{name}</strong>{text}</span></Link></li>)}
      </ul>
    </section>

    <div className={styles.columns}>
      <section aria-labelledby="latest">
        <div className={styles.head}><h2 id="latest">New bookings</h2>{latest.length > 0 && <Link href="/admin/bookings">See all</Link>}</div>
        <div className={styles.list}>
          {month > 0 && <p className={styles.month}><strong>{rupees(month)}</strong> received this month, after refunds</p>}
          {latest.length === 0 && <p className={styles.none}>No bookings yet. They show up here by themselves when someone pays on the website.</p>}
          <ul>
            {latest.map(({ id, name, title, seats, amountINR, isRefunded, at }) => (
              <li key={id}><Link href={`/admin/bookings/${id}`}>
                <Avatar name={name} />
                <span><strong>{name}</strong>{title}<br />{time(at)}</span>
                <span className={styles.end}><strong>{isRefunded ? "Refunded" : amountINR === 0 ? "Free" : rupees(amountINR)}</strong>{count(seats, "seat")}</span>
              </Link></li>
            ))}
          </ul>
        </div>
      </section>

      <div className={styles.side}>
        {later.length > 0 && <section aria-labelledby="later">
          <h2 id="later">After that</h2>
          <ul className={styles.list}>
            {later.map(({ key, title, detail, taken, capacity, days }) => (
              <li key={key}><Link href={bookingsOf(key)}><span><strong>{title}</strong>{detail}<br />{countdown(days)}</span><span className={styles.end}><strong>{capacity ? `${taken} of ${capacity}` : taken}</strong>seats</span></Link></li>
            ))}
          </ul>
        </section>}
        {drafts.length > 0 && <section aria-labelledby="drafts">
          <h2 id="drafts">Not finished yet</h2>
          <ul className={styles.list}>
            {drafts.map(({ href, title, live, left }) => (
              <li key={href}><Link href={href}>
                <span><strong>{title}</strong>{left > 0 ? `${count(left, "thing")} left to do` : live ? "Has changes. Tap “Update website” to show them." : "Ready to put on the website"}</span>
                <b>{left > 0 ? "Continue" : "Open"}</b>
              </Link></li>
            ))}
          </ul>
        </section>}
      </div>
    </div>
  </div>;
}
