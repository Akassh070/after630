"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { markGuest } from "@/app/admin/booking-actions";
import Button from "@/components/ui/Button";
import { Avatar } from "./Look";
import styles from "./admin.module.css";

export type GuestRow = { code: string; index: number; name: string; age: number; arrival: "arrived" | "refused" | null };

export default function GuestList({ guests }: { guests: GuestRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  // Someone else at the door may be ticking people too.
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 20_000);
    return () => clearInterval(timer);
  }, [router]);

  async function mark(guest: GuestRow, arrival: GuestRow["arrival"]) {
    setBusy(guest.code + guest.index);
    setError("");
    const result = await markGuest(guest.code, guest.index, arrival).catch(() => ({ error: "Not saved. Check your internet and tap again." }));
    if (result.error) setError(result.error);
    setBusy("");
  }
  const text = q.trim().toLowerCase();
  const shown = guests.filter(({ name, code }) => !text || name.toLowerCase().includes(text) || code.toLowerCase().includes(text));
  return (
    <section className={styles.box}>
      <div className={`${styles.inline} ${styles.noPrint}`}>
        <label className={styles.field}>Find a name or booking ID<input type="search" value={q} onChange={({ target }) => setQ(target.value)} /></label>
        <Button variant="ghost" onClick={() => window.print()}>Print</Button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {shown.length === 0 && <p className={styles.hint}>{guests.length === 0 ? "Nobody has booked yet. Names show up here when they do." : "Nobody found."}</p>}
      <ul className={styles.guests}>
        {shown.map((guest) => {
          const waiting = busy === guest.code + guest.index;
          const { name, age, code, arrival } = guest;
          return (
            <li key={code + guest.index}>
              <div className={styles.who}><Avatar name={name} /><p><strong>{name}</strong><span>Age {age} · {code}</span></p></div>
              {arrival === null ? <div className={styles.noPrint}>
                <Button disabled={waiting} aria-label={`${name} is here`} onClick={() => mark(guest, "arrived")}>Here</Button>
                <Button variant="ghost" disabled={waiting} aria-label={`No entry for ${name}, wrong age`} onClick={() => { if (window.confirm(`No entry for ${name}, because the ID shows an age outside the limit?`)) mark(guest, "refused"); }}>No entry (age)</Button>
              </div> : <div>
                <b className={arrival === "arrived" ? styles.good : styles.warn}>{arrival === "arrived" ? "Here ✓" : "No entry"}</b>
                <Button variant="ghost" className={styles.noPrint} disabled={waiting} aria-label={`Undo for ${name}`} onClick={() => mark(guest, null)}>Undo</Button>
              </div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
