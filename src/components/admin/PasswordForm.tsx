"use client";

import { useActionState } from "react";
import { newPassword } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

export default function PasswordForm({ user }: { user: string }) {
  const [state, action, busy] = useActionState(newPassword, undefined);
  return (
    <form action={action} className={styles.stack}>
      <input type="hidden" name="username" autoComplete="username" value={user} readOnly />
      <label className={styles.field}>Current password<input name="current" type="password" autoComplete="current-password" required /></label>
      <label className={styles.field}>New password, 12 characters or more<input name="next" type="password" autoComplete="new-password" minLength={12} required /></label>
      <label className={styles.field}>New password again<input name="again" type="password" autoComplete="new-password" minLength={12} required /></label>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      {state?.done && <p className={styles.done} role="status">{state.done}</p>}
      <Button type="submit" disabled={busy}>Change password</Button>
    </form>
  );
}
