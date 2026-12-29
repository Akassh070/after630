"use client";

import { useActionState } from "react";
import { newContent } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

export default function NewContentForm({ kind }: { kind: "event" | "trip" }) {
  const [state, action, busy] = useActionState(newContent.bind(null, kind), undefined);
  return (
    <form action={action} className={styles.box}>
      <div className={styles.inline}>
        <label className={styles.field}>New {kind}<input name="title" maxLength={120} placeholder={`Name of the ${kind}`} required /></label>
        <Button type="submit" disabled={busy}>Create draft</Button>
      </div>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
    </form>
  );
}
