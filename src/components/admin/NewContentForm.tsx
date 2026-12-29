"use client";

import { useActionState } from "react";
import { duplicate, newContent } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";

/** Starts a new event or trip: from nothing, or from an earlier one, which is less typing. */
export default function NewContentForm({ kind, earlier }: { kind: "event" | "trip"; earlier: { id: string; title: string }[] }) {
  const [state, action, busy] = useActionState(newContent.bind(null, kind), undefined);
  return (
    <section id="new" className={styles.box}>
      <h2>Make a new {kind}</h2>
      <form action={action} className={styles.inline}>
        <label className={styles.field}>What’s it called?<input name="title" maxLength={120} placeholder={kind === "trip" ? "Weekend in Polo Forest" : "Strangers & Stories 3.0"} required /></label>
        <Button type="submit" disabled={busy}>Start</Button>
      </form>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      {earlier.length > 0 && <div className={styles.group}>
        <p className={styles.hint}>Or start from an earlier one. The text and photos are copied, and you only change what’s different.</p>
        <div className={styles.row}>
          {earlier.map(({ id, title }) => <form key={id} action={duplicate.bind(null, kind, id)}><Button type="submit" variant="ghost">Copy {title}</Button></form>)}
        </div>
      </div>}
      <p className={styles.hint}>Nobody sees it until you put it on the website.</p>
    </section>
  );
}
