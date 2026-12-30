"use client";

import { useActionState, useState } from "react";
import { newBooking } from "@/app/admin/booking-actions";
import Button from "@/components/ui/Button";
import styles from "./admin.module.css";
import look from "./home.module.css";

export type ItemChoice = { value: string; label: string; priceINR?: number; ages?: { min: number; max: number } };

/** Adds someone who booked on WhatsApp. */
export default function BookingForm({ choices, methods, initial }: { choices: ItemChoice[]; methods: readonly string[]; initial: string }) {
  const [state, action, busy] = useActionState(newBooking, undefined);
  const [item, setItem] = useState(initial);
  const [people, setPeople] = useState([{ name: "", age: "" }]);
  const [form, setForm] = useState({ phone: "", profession: "", note: "", payMethod: "UPI" });
  /** Null follows the price; a typed amount stays. */
  const [amount, setAmount] = useState<string | null>(null);
  const choice = choices.find(({ value }) => value === item);
  const total = amount ?? String((choice?.priceINR ?? 0) * people.length);
  const set = (change: Partial<typeof form>) => setForm({ ...form, ...change });
  const setPerson = (index: number, change: object) => setPeople(people.map((person, i) => (i === index ? { ...person, ...change } : person)));
  const outside = choice?.ages && people.some(({ age }) => age && (Number(age) < choice.ages!.min || Number(age) > choice.ages!.max));

  return (
    <form action={action} className={look.narrow}>
      <section className={styles.box}>
      <h2 className={look.number}><i aria-hidden="true">1</i>What did they book?</h2>
      <label className={styles.field}>For
        <select name="item" value={item} onChange={({ target }) => setItem(target.value)} required>
          <option value="">Choose…</option>
          {choices.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      </section>
      <section className={styles.box}>
      <h2 className={look.number}><i aria-hidden="true">2</i>Who’s coming?</h2>
      {people.map((person, index) => (
        <div key={index} className={styles.person}>
          <label className={styles.field}>{index === 0 ? "Name" : `Person ${index + 1}: name`}
            <input name={index === 0 ? "name" : "otherName"} value={person.name} maxLength={60} autoComplete="off" onChange={({ target }) => setPerson(index, { name: target.value })} required /></label>
          <label className={styles.field}>{index === 0 ? "Age" : `Person ${index + 1}: age`}
            <input name={index === 0 ? "age" : "otherAge"} value={person.age} inputMode="numeric" maxLength={2} pattern="[0-9]+" autoComplete="off" onChange={({ target }) => setPerson(index, { age: target.value.replace(/\D/g, "") })} required /></label>
        </div>
      ))}
      <div className={styles.row}>
        <Button variant="ghost" disabled={people.length >= 30} onClick={() => setPeople([...people, { name: "", age: "" }])}>Add a person</Button>
        {people.length > 1 && <Button variant="ghost" onClick={() => setPeople(people.slice(0, -1))}>Remove the last person</Button>}
      </div>
      {outside && <p className={styles.warnText} role="status">Someone is outside the age limit, {choice!.ages!.min} to {choice!.ages!.max}. You can still add them.</p>}
      <div className={styles.two}>
        <label className={styles.field}>WhatsApp number<input name="phone" type="tel" value={form.phone} maxLength={20} autoComplete="off" onChange={({ target }) => set({ phone: target.value })} required /></label>
        <label className={styles.field}>Profession (optional)<input name="profession" value={form.profession} maxLength={60} autoComplete="off" onChange={({ target }) => set({ profession: target.value })} /></label>
      </div>
      </section>
      <section className={styles.box}>
      <h2 className={look.number}><i aria-hidden="true">3</i>Money</h2>
      <div className={styles.two}>
        <label className={styles.field}>How did they pay?
          <select name="payMethod" value={form.payMethod} onChange={({ target }) => set({ payMethod: target.value })}>{methods.map((method) => <option key={method}>{method}</option>)}</select>
        </label>
        {form.payMethod !== "Free" && <label className={styles.field}>Total they paid, in ₹
          <input name="amount" inputMode="numeric" value={total} maxLength={7} onChange={({ target }) => setAmount(target.value.replace(/\D/g, ""))} required /></label>}
      </div>
      <label className={styles.field}>Private note (optional)<textarea name="note" rows={2} value={form.note} maxLength={1000} onChange={({ target }) => set({ note: target.value })} /></label>
      </section>
      {state?.error && <p className={styles.error} role="alert">{state.error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Adding…" : `Add booking, ${people.length} ${people.length === 1 ? "seat" : "seats"}`}</Button>
    </form>
  );
}
