import type { Metadata } from "next";
import { notFound } from "next/navigation";
import look from "@/components/admin/home.module.css";
import BookingDetail from "@/components/admin/BookingDetail";
import { Avatar, PageHead } from "@/components/admin/Look";
import Button from "@/components/ui/Button";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { bookingsIn, guestsOf, isAutoRefund } from "@/lib/payments/bookings";
import { getAdminItem } from "@/lib/payments/items";
import { STATUS_NAMES, wasPaid } from "@/lib/payments/list";
import { canRefund, suggestRefund, todayInIndia } from "@/lib/payments/manage";
import { paidAmount, refundedAmount } from "@/lib/payments/refunds";
import { buildWaLink, customerMessages, formatWhatsappDisplay } from "@/lib/whatsapp";
import { bookingChoices } from "../choices";

export const metadata: Metadata = { title: "Booking" };

const time = (at: Date) => at.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const money = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export default async function BookingAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireOwner();
  const booking = await bookingsIn(db).findOne({ _id: (await params).id });
  if (!booking) notFound();
  const item = await getAdminItem(booking.itemKey);
  const { customer, notice, code, title, detail, seats } = booking;
  const people = guestsOf(booking);
  const paid = paidAmount(booking);
  const left = paid - refundedAmount(booking);
  const phone = customer.phone && `91${customer.phone}`;
  const about = { name: customer.name, code, title, detail };
  const link = (message: string) => buildWaLink(phone, message) ?? "";
  const isConfirmed = booking.status === "paid";
  const selection = JSON.stringify(booking.selection);
  const optionIndex = item?.options.findIndex((option) => JSON.stringify(option.selection) === selection) ?? -1;
  return <>
    <div className={styles.top}>
      <PageHead title={customer.name} text={<>{title}<br />{detail}</>} back={["/admin/bookings", "All bookings"]} />
      <p className={styles.tags}>
        <b className={!isConfirmed ? styles.plain : item?.cancelled ? styles.warn : styles.good}>{item?.cancelled && isConfirmed ? "Date cancelled" : STATUS_NAMES[booking.status]}</b>
        <b className={styles.plain}>{code}</b>
        {isConfirmed && <b className={styles.plain}>{seats} {seats === 1 ? "seat" : "seats"}</b>}
      </p>
      {phone && <div className={styles.row}>
        <Button href={link(isConfirmed && !item?.cancelled ? customerMessages.confirmed({ ...about, seats, minAge: item?.ages?.min, maxAge: item?.ages?.max }) : `Hi ${customer.name.split(" ")[0]}! This is After630, about your booking ${code} for *${title}*.`)} external variant="whatsapp">{isConfirmed && !item?.cancelled ? "Send confirmation" : "Message on WhatsApp"}</Button>
        <a className={styles.textLink} href={`tel:+${phone}`}>Call {formatWhatsappDisplay(phone)}</a>
      </div>}
    </div>
    <div className={look.split}>
    <aside>
    <section className={styles.box}>
      <h2>Who’s coming</h2>
      <ul className={look.people}>
        {people.map((person, index) => <li key={index}><Avatar name={person.name} /><span><strong>{person.name}</strong>Age {person.age}{index === 0 && customer.profession && ` · ${customer.profession}`}</span>
          {person.cancelled ? <b className={styles.badge}>Not coming</b> : person.arrival && <b className={styles.badge}>{person.arrival === "arrived" ? "Came" : "No entry"}</b>}</li>)}
      </ul>
    </section>
    <section className={styles.box}>
      <h2>Money</h2>
      <div>
        <p className={look.big}>{money(wasPaid(booking) ? paid : booking.amountINR)}</p>
        <p className={styles.hint}>{!wasPaid(booking) ? "Not paid" : booking.payMethod === "Free" ? "Free" : `Paid ${booking.payMethod ? `by ${booking.payMethod}` : "online"}`}. Booked on {time(booking.createdAt)}.</p>
      </div>
      {refundedAmount(booking) > 0 && <p><strong>{money(refundedAmount(booking))}</strong> given back</p>}
      {booking.status === "needs_refund" && <p className={styles.hint}>{isAutoRefund(booking)
        ? "They paid when no seat was left, or after it was cancelled. The refund goes out by itself; nothing for you to do."
        : booking.refundReason === "wrong_amount" ? `The payment was ${money(paid)} instead of ${money(booking.amountINR)}, so there’s no seat. Send it back below.` : "Cashfree turned the automatic refund down. Send it again below."}</p>}
    </section>
    </aside>
    <div>
    <BookingDetail
      key={booking.rev ?? 0}
      id={booking._id} rev={booking.rev ?? 0} name={customer.name} phone={customer.phone} note={booking.note ?? ""} people={people}
      isConfirmed={isConfirmed} isErased={Boolean(booking.erasedAt)} byHand={Boolean(booking.payMethod)}
      canErase={!["pending", "needs_refund"].includes(booking.status) && !(isConfirmed && item && !item.cancelled && item.lastDay >= todayInIndia())}
      canRefund={canRefund(booking)} left={left}
      suggested={[...people.map((_, count) => suggestRefund(booking, item, count)), suggestRefund(booking, item, people.length)]}
      rule={item?.cancelled || booking.status === "needs_refund" ? "All of it, because this one wasn’t their choice." : "Filled in by your refund rule for the seats you cancelled. You can change it."}
      refunds={(booking.refunds ?? []).map((refund) => ({ ...refund, at: time(refund.at) }))}
      notice={notice && phone ? {
        done: Boolean(notice.doneAt), text: notice.kind === "cancelled" ? "This was cancelled. Say sorry and tell them about the refund." : "The date, time or place of this booking changed.",
        link: link(notice.kind === "cancelled" ? customerMessages.cancelled({ ...about, hasPaid: paid > 0 }) : customerMessages.changed(about)),
      } : null}
      choices={isConfirmed ? await bookingChoices(db) : []} current={`${booking.itemKey}|${optionIndex}`}
    />
    </div>
    </div>
  </>;
}
