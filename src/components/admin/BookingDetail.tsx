"use client";

import { useState } from "react";
import { cancelPeople, erase, move, saveBooking, sendRefund, stopRefund, told, type Answer } from "@/app/admin/booking-actions";
import Button from "@/components/ui/Button";
import { NumberField, TextField } from "./fields";
import styles from "./admin.module.css";

type Person = { name: string; age: number; cancelled?: boolean; arrival?: "arrived" | "refused" };
type Props = {
  id: string; rev: number; name: string; phone: string; note: string; people: Person[];
  isConfirmed: boolean; isErased: boolean; canErase: boolean;
  byHand: boolean;
  canRefund: boolean; left: number;
  /** What the refund rule gives for 0, 1, 2… seats cancelled today. */
  suggested: number[];
  rule: string;
  refunds: { id: string; amountINR: number; status: string; at: string; by: string; error?: string; dropped?: boolean }[];
  notice: { text: string; link: string; done: boolean } | null;
  choices: { value: string; label: string }[];
  current: string;
};

const money = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
const REFUND_STATUS: Record<string, string> = { SUCCESS: "done", PENDING: "on its way", ONHOLD: "waiting at Cashfree, check the balance there", SENDING: "being sent", CANCELLED: "not sent", REJECTED: "turned down by the bank" };

export default function BookingDetail(props: Props) {
  const { id, rev, isConfirmed, isErased, byHand, left } = props;
  const [form, setForm] = useState({ name: props.name, phone: props.phone, note: props.note, guests: props.people.map(({ name, age }) => ({ name, age: age as number | undefined })) });
  const [who, setWho] = useState<number[]>([]);
  const [target, setTarget] = useState("");
  const gone = props.people.filter(({ cancelled }) => cancelled).length;
  const [amount, setAmount] = useState<number | undefined>(props.suggested[isConfirmed && gone === 0 ? 0 : gone] || undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<Answer>, question?: string) {
    if (question && !window.confirm(question)) return;
    setBusy(true);
    setError("");
    try {
      const result = await action();
      if (result.error) setError(result.error);
    } catch {
      setError("That didn’t work, or the answer got lost. Reload the page to see what happened before you try again.");
    } finally {
      setBusy(false);
    }
  }
  const active = props.people.filter(({ cancelled }) => !cancelled).length;

  return <>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {props.notice && <section className={styles.box}>
      <h2>{props.notice.done ? "Told them" : "Tell them"}</h2>
      <p>{props.notice.text}</p>
      <div className={styles.row}>
        <Button href={props.notice.link} external variant="whatsapp">Open the WhatsApp message</Button>
        {!props.notice.done && <Button variant="ghost" disabled={busy} onClick={() => run(() => told(id))}>I’ve told them</Button>}
      </div>
    </section>}

    <h2 className={styles.lead}>What do you want to do?</h2>
    <details className={styles.fold}>
      <summary>Change names, ages or number<small>Also to give a seat to someone else</small></summary>
      {form.guests.map((guest, index) => {
        const { cancelled, arrival } = props.people[index];
        const setGuest = (change: object) => setForm({ ...form, guests: form.guests.map((old, i) => (i === index ? { ...old, ...change } : old)) });
        return (
          <div key={index} className={styles.person}>
            <TextField label={`Person ${index + 1}${cancelled ? " (cancelled)" : arrival === "arrived" ? " (came)" : arrival === "refused" ? " (no entry, age)" : ""}`} max={60} value={guest.name} disabled={isErased} onChange={(name) => setGuest({ name })} />
            <NumberField label="Age" value={guest.age} onChange={(age) => setGuest({ age })} />
          </div>
        );
      })}
      <div className={styles.two}>
        <TextField label="Booked by" max={60} value={form.name} disabled={isErased} onChange={(name) => setForm({ ...form, name })} />
        <TextField label="WhatsApp number" type="tel" max={20} value={form.phone} disabled={isErased} onChange={(phone) => setForm({ ...form, phone })} />
      </div>
      <TextField label="Private note" rows={2} max={1000} value={form.note} onChange={(note) => setForm({ ...form, note })} />
      <div className={styles.row}><Button disabled={busy} onClick={() => run(() => saveBooking(id, rev, { ...form, guests: form.guests.map(({ name, age }) => ({ name, age: age ?? -1 })) }))}>Save details</Button></div>
      <p className={styles.hint}>Giving a seat to someone else? Just change the name and age.</p>
    </details>

    {isConfirmed && <details className={styles.fold}>
      <summary>Someone isn’t coming<small>Cancel one seat or the whole booking</small></summary>
      <fieldset className={styles.rows}>
        <legend>Who isn’t coming?</legend>
        {props.people.map((person, index) => !person.cancelled && (
          <label key={index} className={styles.check}>
            <input type="checkbox" checked={who.includes(index)} onChange={({ target: box }) => setWho(box.checked ? [...who, index] : who.filter((i) => i !== index))} />{person.name}
          </label>
        ))}
      </fieldset>
      <div className={styles.row}>
        <Button variant="ghost" disabled={busy || who.length === 0} onClick={() => run(() => cancelPeople(id, rev, who), `Cancel ${who.length === active ? "the whole booking" : `${who.length} of ${active} seats`}? ${who.length === 1 ? "The seat opens" : "The seats open"} again right away. No money is sent yet: do that next, under “Give money back”.`)}>
          Cancel {who.length === 0 ? "seats" : who.length === active ? "the whole booking" : who.length === 1 ? "1 seat" : `${who.length} seats`}
        </Button>
      </div>
    </details>}

    {(props.canRefund || props.refunds.length > 0) && <details className={styles.fold} open={!isConfirmed || gone > 0 || props.suggested[0] > 0 || props.refunds.length > 0}>
      <summary>Give money back<small>Refund all or part of it</small></summary>
      {props.refunds.length > 0 && <ul className={styles.lines}>
        {props.refunds.map((refund) => <li key={refund.id}>
          <strong>{money(refund.amountINR)}: {refund.error && refund.status === "SENDING" ? "not accepted by Cashfree yet, we keep trying" : byHand ? "given back by you" : REFUND_STATUS[refund.status] ?? refund.status}</strong>
          <span>{refund.at}, {refund.by}</span>
          {refund.error && refund.status === "SENDING" && <>
            <span>{refund.error}</span>
            <Button variant="ghost" disabled={busy} onClick={() => run(() => stopRefund(id, refund.id), "Stop trying this refund? You can then send another one.")}>Stop trying</Button>
          </>}
        </li>)}
      </ul>}
      {props.canRefund && <>
        <NumberField label="Amount to give back" prefix="₹" value={amount} onChange={setAmount} hint={`Up to ${money(left)}. ${props.rule}`} />
        <div className={styles.row}>
          <Button disabled={busy || !amount || amount > left} onClick={() => run(() => sendRefund(id, rev, amount!), byHand
            ? `Note that you gave back ${money(amount!)}? No money moves: send it yourself by UPI, cash or bank.`
            : `Send ${money(amount!)} back to the account they paid from? This can’t be undone.`)}>
            {byHand ? `I gave back ${money(amount ?? 0)}` : `Refund ${money(amount ?? 0)}`}
          </Button>
        </div>
        <p className={styles.hint}>{byHand ? "They didn’t pay on the website, so give the money back yourself first." : "Goes through Cashfree to the account they paid from, usually in 7 to 10 working days."}{isConfirmed && gone === 0 ? " Their seats stay booked until you cancel them." : ""}</p>
      </>}
    </details>}

    {isConfirmed && props.choices.length > 0 && <details className={styles.fold}>
      <summary>Move to another date or event<small>The seat here opens again</small></summary>
      <label className={styles.field}>To another event, date, city or package
        <select value={target} onChange={({ target: { value } }) => setTarget(value)}>
          <option value="">Choose…</option>
          {props.choices.filter(({ value }) => value !== props.current).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <div className={styles.row}><Button variant="ghost" disabled={busy || !target} onClick={() => run(() => move(id, rev, target), "Move this booking? If the price is different, settle that with them yourself.")}>Move booking</Button></div>
    </details>}

    {props.canErase && !isErased && <details className={styles.fold}>
      <summary>Delete their personal details<small>When they ask you to</small></summary>
      <p className={styles.hint}>If they ask for it. Names, ages, number and note go for good; the amounts stay for your accounts.</p>
      <div className={styles.row}><Button variant="ghost" disabled={busy} onClick={() => run(() => erase(id, rev), "Delete the names, ages, number and note of this booking for good?")}>Delete personal details</Button></div>
    </details>}
  </>;
}
