"use client";

import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { formatPriceINR } from "@/lib/trips/availability";
import type { BookableItem, Selection } from "@/lib/payments/items";
import { validateBooking, type FieldErrors } from "@/lib/payments/validation";
import { openCheckout } from "./checkout";
import { rememberBooking } from "./myBookings";
import styles from "./booking.module.css";

type Props = {
  item: Pick<BookableItem, "title" | "detail" | "priceINR" | "minAge" | "maxAge" | "maxPerBooking" | "refund" | "path">;
  selection: Selection;
  initialSeats?: number;
  whatsappHref: string | null;
};

const FAILURES: Record<string, string> = {
  closed: "Online booking is closed for this one. Please message us on WhatsApp.",
  too_many: "Too many tries from this connection. Please wait 10 minutes, or message us on WhatsApp.",
  try_again: "That didn’t go through. Please press Pay again.",
  gateway: "The payment page didn’t open and you haven’t been charged. Please try again in a minute.",
};

export default function BookingForm({ item, selection, initialSeats = 1, whatsappHref }: Props) {
  const [fields, setFields] = useState({ name: "", phone: "", age: "", profession: "", terms: false });
  const [others, setOthers] = useState(() =>
    Array.from({ length: Math.min(item.maxPerBooking, Math.max(1, initialSeats)) - 1 }, () => ({ name: "", age: "" })));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  // The same details keep the same ID, so a second click can't make a second booking.
  const requestId = useRef<string | null>(null);

  const seats = others.length + 1;
  const total = formatPriceINR(item.priceINR * seats);

  // Coming back from the payment page can restore this page exactly as it was left.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) setBusy(false); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  function edited(field: string) {
    requestId.current = null;
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== field)));
  }
  function update<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields((prev) => ({ ...prev, [key]: value }));
    edited(key);
  }
  function updateOther(index: number, key: "name" | "age", value: string) {
    setOthers((prev) => prev.map((person, i) => (i === index ? { ...person, [key]: value } : person)));
    edited(`others.${index}.${key}`);
  }
  function setSeats(count: number) {
    setOthers((prev) => Array.from({ length: count - 1 }, (_, i) => prev[i] ?? { name: "", age: "" }));
    setErrors({});
    requestId.current = null;
  }

  function showErrors(found: FieldErrors) {
    setErrors(found);
    setFailure(found.seats ?? "Please check the highlighted details.");
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const form = { ...fields, others };
    const checked = validateBooking(form, item);
    if ("errors" in checked) return showErrors(checked.errors);

    setBusy(true);
    setErrors({});
    setFailure("");
    requestId.current ??= newRequestId();
    let bookingId: string | undefined;
    try {
      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selection, requestId: requestId.current, form }),
        signal: AbortSignal.timeout(45_000),
      });
      const result = await response.json();
      if (response.ok) {
        bookingId = result.bookingId as string;
        rememberBooking(item.path, bookingId);
        await openCheckout(result);
        return; // The browser is on its way to the payment page.
      }
      requestId.current = null;
      if (result.reason === "invalid") showErrors(result.errors);
      else if (result.reason === "sold_out") {
        setFailure(result.seatsLeft > 0
          ? `Only ${result.seatsLeft} ${result.seatsLeft === 1 ? "seat is" : "seats are"} left online. Please choose fewer.`
          : "Online seats are full right now. Please message us on WhatsApp.");
      } else setFailure(FAILURES[result.reason] ?? FAILURES.gateway);
    } catch {
      // The booking exists but its payment page didn't open: that page offers another try.
      // A full page load, so no analytics script from this page is running there.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (bookingId) return window.location.assign(`/booking/${bookingId}`);
      setFailure("We couldn’t reach the server. Check your internet and press Pay again.");
    }
    setBusy(false);
  }

  const ageLabel = `Age (${item.minAge} to ${item.maxAge})`;
  const ageInput = { inputMode: "numeric", maxLength: 3, autoComplete: "off" } as const;

  return (
    <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
      <fieldset className={styles.group}>
        <legend>How many seats?</legend>
        <div className={styles.stepper}>
          <button type="button" aria-label="One seat less" disabled={seats <= 1} onClick={() => setSeats(seats - 1)}>−</button>
          <span aria-live="polite">{seats}</span>
          <button type="button" aria-label="One seat more" disabled={seats >= item.maxPerBooking} onClick={() => setSeats(seats + 1)}>+</button>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend>Your details</legend>
        <Field name="name" label="Full name" error={errors.name} value={fields.name} onChange={(v) => update("name", v)} autoComplete="name" maxLength={60} />
        <Field name="phone" label="WhatsApp or mobile number" error={errors.phone} value={fields.phone} onChange={(v) => update("phone", v)} type="tel" autoComplete="tel" maxLength={18} />
        <div className={styles.row}>
          <Field name="age" label={ageLabel} error={errors.age} value={fields.age} onChange={(v) => update("age", v)} {...ageInput} />
          <Field name="profession" label="Profession" error={errors.profession} value={fields.profession} onChange={(v) => update("profession", v)} autoComplete="organization-title" maxLength={60} />
        </div>
      </fieldset>

      {others.map((person, i) => (
        <fieldset key={i} className={styles.group}>
          <legend>Person {i + 2}</legend>
          <div className={styles.row}>
            <Field name={`others.${i}.name`} label="Full name" error={errors[`others.${i}.name`]} value={person.name} onChange={(v) => updateOther(i, "name", v)} autoComplete="off" maxLength={60} />
            <Field name={`others.${i}.age`} label={ageLabel} error={errors[`others.${i}.age`]} value={person.age} onChange={(v) => updateOther(i, "age", v)} {...ageInput} />
          </div>
        </fieldset>
      ))}

      <div className={styles.refund}>
        <h2>Please enter the correct age</h2>
        <p>Carry an ID that shows your age. If a person’s ID shows an age outside {item.minAge} to {item.maxAge}, they can’t join and their seat won’t be refunded.</p>
      </div>

      <div className={styles.refund}>
        <h2>If you can’t come</h2>
        {item.refund.map((line) => <p key={line}>{line}</p>)}
      </div>

      <div className={styles.refund}>
        <h2>When is my seat booked?</h2>
        <p>As soon as your payment goes through. If someone else pays for the last seat before you, you get a full refund automatically, usually in 7 to 10 working days.</p>
      </div>

      <div className={styles.terms}>
        <input
          id="booking-terms"
          type="checkbox"
          checked={fields.terms}
          aria-invalid={Boolean(errors.terms)}
          aria-describedby={errors.terms ? "booking-terms-error" : undefined}
          onChange={(e) => update("terms", e.target.checked)}
        />
        <label htmlFor="booking-terms">
          I accept the age and refund rules above and the <Link href="/terms" target="_blank">Terms</Link>,{" "}
          <Link href="/cancellation-refunds" target="_blank">Refund Policy</Link> and{" "}
          <Link href="/privacy" target="_blank">Privacy Policy</Link>.
        </label>
      </div>
      {errors.terms && <p id="booking-terms-error" className={styles.error}>{errors.terms}</p>}

      <div className={styles.total}>
        <span>{seats} × {formatPriceINR(item.priceINR)}</span>
        <strong>{total}</strong>
      </div>
      <p role="alert" className={failure ? styles.failure : undefined}>{failure}</p>
      <Button type="submit" fullWidth disabled={busy}>{busy ? "Opening the payment page…" : `Pay ${total}`}</Button>
      <p className={styles.help}>Pay by UPI, card or net banking on Cashfree’s secure page.</p>
      {whatsappHref && (
        <Button href={whatsappHref} external variant="whatsapp" fullWidth>
          <WhatsAppIcon className={styles.whatsappIcon} />
          Enquire on WhatsApp
        </Button>
      )}
    </form>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  name: string;
  label: string;
  error?: string;
  onChange: (value: string) => void;
};

function Field({ name, label, error, onChange, ...input }: FieldProps) {
  const id = `booking-${name.replaceAll(".", "-")}`;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        {...input}
        id={id}
        className={styles.input}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </div>
  );
}

/** randomUUID only exists on https and localhost, so a phone testing over plain http needs this. */
function newRequestId(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
