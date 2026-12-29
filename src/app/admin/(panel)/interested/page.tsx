import type { Metadata } from "next";
import { deleteInterested } from "@/app/admin/booking-actions";
import { InterestedForm } from "@/components/admin/SmallForms";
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
    <h1>Interested people</h1>
    <p className={styles.hint}>People who asked and may join later. Only you see this list. Delete someone when they ask you to.</p>
    <InterestedForm />
    <ul className={styles.cards}>
      {people.map(({ _id, name, phone, about, note, at }) => (
        <li key={_id} className={styles.card}>
          <strong>{name}</strong>
          <span>{[formatWhatsappDisplay(`91${phone}`), about, at.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })].filter(Boolean).join(" · ")}</span>
          {note && <span>{note}</span>}
          <div className={styles.row}>
            <Button href={buildWaLink(`91${phone}`, `Hi ${name.split(" ")[0]}! This is After630.`)!} external variant="whatsapp">WhatsApp {name}</Button>
            <form action={deleteInterested.bind(null, _id)}><Button type="submit" variant="ghost">Delete {name}</Button></form>
          </div>
        </li>
      ))}
    </ul>
  </>;
}
