import type { Metadata } from "next";
import { deleteInterested } from "@/app/admin/booking-actions";
import { InterestedForm } from "@/components/admin/SmallForms";
import look from "@/components/admin/home.module.css";
import { Avatar, PageHead } from "@/components/admin/Look";
import Button from "@/components/ui/Button";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";
import { listInterested } from "@/lib/admin/interested";
import { buildWaLink, formatWhatsappDisplay } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Interested people" };

export default async function InterestedAdminPage() {
  const { db } = await requireOwner();
  const people = await listInterested(db);
  return <>
    <PageHead title="Interested people" text="People who asked and may join later. Message them when a new event is ready. Only you see this list." />
    <div className={look.split}>
    <aside><InterestedForm /></aside>
    <div>
    {people.length === 0 && <section className={look.empty}><h2>Nobody here yet</h2><p>When someone asks on WhatsApp or Instagram but can’t come this time, write their name down here.</p></section>}
    <ul className={styles.cards}>
      {people.map(({ _id, name, phone, about, note, at }) => (
        <li key={_id} className={styles.card}>
          <div className={look.person}><Avatar name={name} /><strong>{name}</strong></div>
          <span>{[formatWhatsappDisplay(`91${phone}`), about, at.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })].filter(Boolean).join(" · ")}</span>
          {note && <span>{note}</span>}
          <div className={styles.row}>
            <Button href={buildWaLink(`91${phone}`, `Hi ${name.split(" ")[0]}! This is After630.`)!} external variant="whatsapp">WhatsApp {name}</Button>
            <form action={deleteInterested.bind(null, _id)}><Button type="submit" variant="ghost">Delete {name}</Button></form>
          </div>
        </li>
      ))}
    </ul>
    </div>
    </div>
  </>;
}
