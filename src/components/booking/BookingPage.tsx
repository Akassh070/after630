import Breadcrumb, { type Crumb } from "@/components/ui/Breadcrumb";
import type { BookableItem, Selection } from "@/lib/payments/items";
import BookingForm from "./BookingForm";
import OpenBookings from "./OpenBookings";
import styles from "./booking.module.css";

/** Shared by the event and trip booking pages. */
export default function BookingPage({ crumbs, item, selection, seats, whatsappHref }: {
  crumbs: Crumb[];
  item: BookableItem;
  selection: Selection;
  seats?: number;
  whatsappHref: string | null;
}) {
  const { title, detail, priceINR, minAge, maxAge, maxPerBooking, refund, path } = item;
  return (
    <section className={styles.page}>
      <div className={`container ${styles.narrow}`}>
        <Breadcrumb items={[...crumbs, { label: "Book" }]} />
        <h1 className={styles.title}>Book your seat</h1>
        <p className={styles.itemTitle}>{title}</p>
        <p className={styles.detail}>{detail}</p>
        <p className={styles.note}><strong>Ages {minAge} to {maxAge} only.</strong> Please carry an ID.</p>
        <OpenBookings path={path} />
        <BookingForm
          item={{ title, detail, priceINR, minAge, maxAge, maxPerBooking, refund, path }}
          selection={selection}
          initialSeats={seats}
          whatsappHref={whatsappHref}
        />
      </div>
    </section>
  );
}
