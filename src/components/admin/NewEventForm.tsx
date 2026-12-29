"use client";

import { useActionState } from "react";
import { newEvent } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

export default function NewEventForm() {
  const [state, action, busy] = useActionState(newEvent, undefined);
  return (
    <form action={action} className={styles.box}>
      <div className={styles.inline}>
        <label className={styles.field}>New event<input name="title" maxLength={120} placeholder="Name of the event" required /></label>
        <Button type="submit" disabled={busy}>Create draft</Button>
      </div>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
    </form>
  );
}
