import type { Metadata } from "next";
import Link from "next/link";
import { unhold } from "@/app/admin/booking-actions";
import BookingFilter from "@/components/admin/BookingFilter";
import look from "@/components/admin/home.module.css";
import { Avatar, Meter, PageHead } from "@/components/admin/Look";
import { HoldForm } from "@/components/admin/SmallForms";
import Button from "@/components/ui/Button";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import type { Booking } from "@/lib/payments/bookings";
import { getAdminItem, listAdminItems } from "@/lib/payments/items";
import { bookingsNeedingAttention, bookingsToTell, FILTERS, findBookings, isFilter, moneyFor, needsAttention, STATUS_NAMES, wasPaid } from "@/lib/payments/list";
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
      <Link href={`/admin/bookings/${booking._id}`} >
        <Avatar name={booking.customer.name} />
        <span>
          <strong>{booking.customer.name}</strong>{booking.title}<br />{booking.detail}
          <span className={styles.tags}>
            <b className={booking.status === "paid" ? styles.good : styles.plain}>{STATUS_NAMES[booking.status]}</b>
            {needsAttention(booking) && <b className={styles.warn}>Look at the refund</b>}
            {booking.notice && !booking.notice.doneAt && booking.status === "paid" && <b className={styles.warn}>Tell them</b>}
            <span>{booking.code}</span>
          </span>
        </span>
        <span className={look.end}>
          <strong>{money(wasPaid(booking) ? paidAmount(booking) : booking.amountINR)}{wasPaid(booking) && <small> {booking.payMethod ?? "online"}</small>}</strong>
          {!wasPaid(booking) ? "not paid" : back > 0 ? `${money(back)} given back` : ""}{booking.status !== "cancelled" && <><br />{seats(booking.seats)}</>}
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
    bookingsToTell(db),
    itemKey ? seatsSold(db, itemKey) : 0, itemKey ? heldSeats(db, itemKey) : [], itemKey ? moneyFor(db, itemKey) : null,
  ]);
  const query = new URLSearchParams({ item: itemKey, status, q });
  const today = todayInIndia();
  return <>
    <PageHead title="Bookings" text="Everyone who booked. Tap a name to message them, change something or give money back.">
      <Button href={`/admin/bookings/new${itemKey ? `?item=${encodeURIComponent(itemKey)}` : ""}`}>Add a WhatsApp booking</Button>
    </PageHead>
    {attention.length > 0 && status !== "attention" && <section className={look.todo}><h2>Refunds that need you</h2><ul className={look.list}>{attention.map((booking) => <BookingCard key={booking._id} booking={booking} />)}</ul></section>}
    {toTell.length > 0 && <section className={look.todo} id="tell">
      <h2>People to tell</h2>
      <p className={styles.hint}>Something changed or was cancelled. Tap a name: the WhatsApp message is already written.</p>
      <ul className={look.list}>{toTell.map((booking) => <BookingCard key={booking._id} booking={booking} />)}</ul>
    </section>}

    <section className={styles.box}>
      <BookingFilter
        key={String(query)} itemKey={itemKey} status={status} q={q}
        items={[
          ...items.toReversed().map(({ key, title, detail, lastDay }) => ({ key, name: `${title} · ${detail}${lastDay && lastDay < today ? " (over)" : ""}` })),
          ...(itemKey && !item ? [{ key: itemKey, name: itemKey }] : []),
        ]}
      />
      <nav className={styles.tabs} aria-label="Which bookings">
        {Object.entries(FILTERS).map(([value, name]) => <Link key={value} href={`/admin/bookings?${new URLSearchParams({ item: itemKey, status: value, q })}`} aria-current={value === status ? "page" : undefined}>{name}</Link>)}
      </nav>
    </section>

    {itemKey && sums && <section className={styles.box}>
      <div><h2>{item?.title ?? itemKey}</h2>{item && <p>{item.detail}{item.cancelled && " · Cancelled"}</p>}</div>
      <Meter taken={taken} capacity={item?.capacity} />
      <dl className={styles.numbers}>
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
      {bookings.length === 0 && <p className={styles.hint}>{q ? "Nobody found. Check the spelling, or try the phone number." : status || itemKey ? "None here." : "No bookings yet."}</p>}
      <ul className={look.list}>{bookings.map((booking) => <BookingCard key={booking._id} booking={booking} />)}</ul>
      {/* A plain link: this is a file, not a page. */}
      {bookings.length > 0 && <a className={styles.textLink} href={`/admin/bookings/export?${query}`} download>Download this list for Excel</a>}
    </section>
  </>;
}
