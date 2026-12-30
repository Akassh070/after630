"use client";

import { useActionState } from "react";
import { hold, newInterested } from "@/app/admin/booking-actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

export function HoldForm({ itemKey }: { itemKey: string }) {
  const [state, action, busy] = useActionState(hold, undefined);
  return (
    <form action={action} className={styles.stack}>
      <input type="hidden" name="item" value={itemKey} />
      <div className={styles.two}>
        <label className={styles.field}>Seats to keep back<input name="seats" inputMode="numeric" pattern="[0-9]+" maxLength={3} required /></label>
        <label className={styles.field}>For whom?<input name="note" maxLength={100} placeholder="Partner, team…" /></label>
      </div>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      <div><Button type="submit" variant="ghost" disabled={busy}>Keep back</Button></div>
    </form>
  );
}

export function InterestedForm() {
  const [state, action, busy] = useActionState(newInterested, undefined);
  return (
    <form action={action} className={styles.box}>
      <h2>Add someone</h2>
      <div className={styles.stack}>
        <label className={styles.field}>Name<input name="name" maxLength={60} autoComplete="off" required /></label>
        <label className={styles.field}>WhatsApp number<input name="phone" type="tel" maxLength={20} autoComplete="off" required /></label>
        <label className={styles.field}>Interested in<input name="about" maxLength={120} placeholder="Next evening, a mountain trip…" /></label>
        <label className={styles.field}>Note (optional)<input name="note" maxLength={500} /></label>
      </div>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      {state?.done && <p className={styles.done} role="status">{state.done}</p>}
      <div><Button type="submit" disabled={busy}>Add to the list</Button></div>
    </form>
  );
}
