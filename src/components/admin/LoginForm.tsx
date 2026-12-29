"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

export default function LoginForm() {
  const [state, action, busy] = useActionState(login, undefined);
  return (
    <form action={action} className={styles.stack}>
      <label className={styles.field}>Name<input name="name" autoComplete="username" autoCapitalize="none" required /></label>
      <label className={styles.field}>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Log in"}</Button>
    </form>
  );
}
