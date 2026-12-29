"use client";

import { useActionState } from "react";
import { newHelper } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

export default function HelperForm() {
  const [state, action, busy] = useActionState(newHelper, undefined);
  return (
    <form action={action} className={styles.stack}>
      <div className={styles.two}>
        <label className={styles.field}>Helper’s login name<input name="name" autoComplete="off" autoCapitalize="none" maxLength={60} required /></label>
        <label className={styles.field}>Password for them, 12 characters or more<input name="password" type="text" autoComplete="off" minLength={12} required /></label>
      </div>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      {state?.done && <p className={styles.done} role="status">{state.done}</p>}
      <Button type="submit" disabled={busy}>Add helper</Button>
    </form>
  );
}
