import type { Metadata } from "next";
import Link from "next/link";
import { unhold } from "@/app/admin/booking-actions";
import { HoldForm } from "@/components/admin/SmallForms";
import Button from "@/components/ui/Button";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { bookingsIn, type Booking } from "@/lib/payments/bookings";
import { getAdminItem, listAdminItems } from "@/lib/payments/items";
import { bookingsNeedingAttention, FILTERS, findBookings, isFilter, moneyFor, needsAttention, STATUS_NAMES, wasPaid } from "@/lib/payments/list";
import { todayInIndia } from "@/lib/payments/manage";
import { paidAmount, refundedAmount } from "@/lib/payments/refunds";
import { heldSeats, seatsSold } from "@/lib/payments/seats";

export const metadata: Metadata = { title: "Bookings" };

const money = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
const seats = (count: number) => `${count} ${count === 1 ? "seat" : "seats"}`;

function BookingCard({ booking }: { booking: Booking }) {
  const back = refundedAmount(booking);
  return (
    <li>
      <Link href={`/admin/bookings/${booking._id}`} className={styles.card}>
        <strong>{booking.customer.name}</strong>
        <span>{booking.title} · {booking.detail}</span>
        <span className={styles.tags}>
          <b className={booking.status === "paid" ? styles.good : styles.plain}>{STATUS_NAMES[booking.status]}</b>
          {needsAttention(booking) && <b className={styles.warn}>Look at the refund</b>}
          {booking.notice && !booking.notice.doneAt && booking.status === "paid" && <b className={styles.warn}>Tell them</b>}
          <span>{booking.status === "cancelled" ? "" : `${seats(booking.seats)} · `}{wasPaid(booking) ? `${money(paidAmount(booking))} ${booking.payMethod ?? "online"}` : `${money(booking.amountINR)} not paid`}{back > 0 && ` · ${money(back)} back`} · {booking.code}</span>
        </span>
      </Link>
    </li>
  );
}

export default async function BookingsAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { db } = await requireOwner();
  const params = await searchParams;
  const read = (name: string) => (typeof params[name] === "string" ? params[name] : "").slice(0, 200);
  const [itemKey, q, wanted] = [read("item"), read("q"), read("status")];
  const status = isFilter(wanted) ? wanted : "";
  const [bookings, items, item, attention, toTell, taken, held, sums] = await Promise.all([
    findBookings(db, { itemKey, status, q }), listAdminItems(), itemKey ? getAdminItem(itemKey) : undefined, bookingsNeedingAttention(db),
    bookingsIn(db).find({ status: "paid", notice: { $exists: true }, "notice.doneAt": { $exists: false } }).sort({ itemKey: 1 }).toArray(),
    itemKey ? seatsSold(db, itemKey) : 0, itemKey ? heldSeats(db, itemKey) : [], itemKey ? moneyFor(db, itemKey) : null,
  ]);
  const query = new URLSearchParams({ item: itemKey, status, q });
  const today = todayInIndia();
  return <>
    <h1>Bookings</h1>
    <div className={styles.row}>
      <Button href={`/admin/bookings/new${itemKey ? `?item=${encodeURIComponent(itemKey)}` : ""}`}>Add a WhatsApp booking</Button>
      <Button href="/admin/interested" variant="ghost">Interested people</Button>
    </div>
    {attention.length > 0 && status !== "attention" && <section className={styles.group}><h2>Refunds that need you</h2><ul className={styles.cards}>{attention.map((booking) => <BookingCard key={booking._id} booking={booking} />)}</ul></section>}
    {toTell.length > 0 && <section className={styles.group} id="tell">
      <h2>People to tell</h2>
      <p className={styles.hint}>Something changed or was cancelled. Open each one for a ready WhatsApp message.</p>
      <ul className={styles.cards}>{toTell.map((booking) => <BookingCard key={booking._id} booking={booking} />)}</ul>
    </section>}

    <form className={styles.box}>
      <div className={styles.three}>
        <label className={styles.field}>Event or trip
          <select name="item" defaultValue={itemKey}>
            <option value="">All</option>
            {items.toReversed().map(({ key, title, detail, lastDay }) => <option key={key} value={key}>{title} · {detail}{lastDay && lastDay < today ? " (over)" : ""}</option>)}
            {itemKey && !item && <option value={itemKey}>{itemKey}</option>}
          </select>
        </label>
        <label className={styles.field}>Show
          <select name="status" defaultValue={status}>{Object.entries(FILTERS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
        </label>
        <label className={styles.field}>Name, number or booking ID<input type="search" name="q" defaultValue={q} maxLength={80} /></label>
      </div>
      <div className={styles.row}>
        <Button type="submit">Show</Button>
        {/* A plain link: this is a file, not a page. */}
        <a className={styles.textLink} href={`/admin/bookings/export?${query}`} download>Download for Excel</a>
      </div>
    </form>

    {itemKey && sums && <section className={styles.box}>
      <h2>{item?.title ?? itemKey}</h2>
      {item && <p>{item.detail}{item.cancelled && " · Cancelled"}</p>}
      <dl className={styles.numbers}>
        <div><dt>Seats taken</dt><dd>{taken}{item?.capacity ? ` of ${item.capacity}` : ""}</dd></div>
        <div><dt>People coming</dt><dd>{sums.people}</dd></div>
        <div><dt>Paid online</dt><dd>{money(sums.online)}</dd></div>
        <div><dt>Paid to you</dt><dd>{money(sums.byHand)}</dd></div>
        <div><dt>Given back</dt><dd>{money(sums.refunded)}</dd></div>
      </dl>
      <div className={styles.row}><Button href={`/admin/guests?item=${encodeURIComponent(itemKey)}`} variant="ghost">Guest list</Button></div>
      {held.length > 0 && <ul className={styles.lines}>
        {held.map((sale) => <li key={sale.id}><strong>{seats(sale.seats)} kept back{sale.note && ` for ${sale.note}`}</strong><form action={unhold.bind(null, itemKey, sale.id)}><Button type="submit" variant="ghost">Open again</Button></form></li>)}
      </ul>}
      {item && !item.cancelled && item.lastDay >= today && <details><summary>Keep seats back</summary><HoldForm itemKey={itemKey} /></details>}
    </section>}

    <section className={styles.group}>
      <h2>{q ? "Found" : FILTERS[status]}: {bookings.length}{bookings.length === 300 && ", the newest"}</h2>
      {bookings.length === 0 && <p className={styles.hint}>Nothing here{q || status || itemKey ? " with this choice" : " yet"}.</p>}
      <ul className={styles.cards}>{bookings.map((booking) => <BookingCard key={booking._id} booking={booking} />)}</ul>
    </section>
  </>;
}
