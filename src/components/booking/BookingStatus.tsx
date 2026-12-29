"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { formatPriceINR } from "@/lib/trips/availability";
import { buildBookingConfirmedMessage, buildBookingHelpMessage, buildGreetingMessage, buildWaLink } from "@/lib/whatsapp";
import { openCheckout, type Checkout } from "./checkout";
import styles from "./booking.module.css";

type State = "confirmed" | "checking" | "not_completed" | "expired" | "refund" | "refunding" | "refunded" | "cancelled";
type View = {
  state: State;
  code: string;
  title: string;
  detail: string;
  path: string;
  seats: number;
  amountINR: number;
  /** The event was cancelled before the payment arrived. */
  cancelled?: boolean;
  retry?: Checkout;
};

const COPY: Record<State, { title: string; text: string; tone: string }> = {
  confirmed: { title: "Your seat is confirmed", text: "We’ve received your payment. Send us your booking ID on WhatsApp so we can stay in touch.", tone: styles.good },
  checking: { title: "Checking your payment", text: "This can take a few minutes. Keep this page open, it updates by itself. Please don’t pay again.", tone: styles.wait },
  not_completed: { title: "Payment not completed", text: "We haven’t received a payment. If money left your account, wait a few minutes: this page updates by itself.", tone: styles.bad },
  expired: { title: "This booking has expired", text: "We didn’t receive a payment, so no seat was booked. You can book again if seats are left.", tone: styles.bad },
  refunding: { title: "The seats just sold out", text: "Someone paid just before you, so we couldn’t give you a seat. You’ll get a full refund to the account you paid from, usually in 7 to 10 working days. You don’t need to do anything.", tone: styles.bad },
  refunded: { title: "Your payment was refunded", text: "The seats sold out before your payment reached us. Your full refund has been sent to the account you paid from.", tone: styles.wait },
  cancelled: { title: "This booking was cancelled", text: "Your seat is no longer booked. If a refund is due, it goes to the account you paid from. Questions? Message us with your booking ID.", tone: styles.wait },
  refund: { title: "We couldn’t confirm your seat", text: "Your payment reached us, but the booking couldn’t be completed. We’ll refund you. Message us with your booking ID.", tone: styles.bad },
};
const CANCELLED: Partial<typeof COPY> = {
  refunding: { ...COPY.refunding, title: "This date was called off", text: "Your payment reached us after it was called off. You’ll get a full refund to the account you paid from, usually in 7 to 10 working days. You don’t need to do anything." },
  refunded: { ...COPY.refunded, text: "This date was called off. Your full refund has been sent to the account you paid from." },
};
const FINAL: State[] = ["confirmed", "expired", "refund", "refunded", "cancelled"];
const PAID: State[] = ["confirmed", "refund", "refunding", "refunded", "cancelled"];

export default function BookingStatus({ id, whatsappNumber }: { id: string; whatsappNumber: string | null }) {
  const [view, setView] = useState<View | null>(null);
  const [missing, setMissing] = useState(false);
  const [trouble, setTrouble] = useState(false);
  const [opening, setOpening] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let tries = 0;
    let failures = 0;
    async function check() {
      let done = false;
      let answered = false;
      try {
        const response = await fetch(`/api/payments/status?booking=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(12_000) });
        const body = await response.json(); // always read it, or the browser keeps the request open
        if (stopped) return;
        if (response.status === 404) {
          setMissing(true);
          done = answered = true;
        } else if (response.ok) {
          const next: View = body;
          setView(next);
          answered = true;
          done = FINAL.includes(next.state);
        }
      } catch { /* offline for a moment: the next try may work */ }
      if (stopped) return;
      tries += 1;
      failures = answered ? 0 : failures + 1;
      setTrouble(failures >= 2);
      // Often for the first minute, every 20 seconds for 20 minutes, then once a minute.
      if (!done) timer = setTimeout(check, tries < 15 ? 4_000 : tries < 75 ? 20_000 : 60_000);
    }
    check();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id]);

  async function payAgain(retry: Checkout) {
    setOpening(true);
    setRetryFailed(false);
    try {
      await openCheckout(retry);
    } catch {
      setOpening(false);
      setRetryFailed(true);
    }
  }

  const copy = missing
    ? { title: "Booking not found", text: "Check the link, or message us on WhatsApp and we’ll look it up.", tone: styles.bad }
    : view ? (view.cancelled && CANCELLED[view.state]) || COPY[view.state]
    : trouble ? { title: "We can’t check your payment right now", text: "If you’ve paid, please don’t pay again. This page keeps trying, or you can message us on WhatsApp.", tone: styles.bad }
    : { ...COPY.checking, text: "This takes a few seconds. Please don’t close the page." };
  const message = missing ? buildGreetingMessage()
    : !view ? buildBookingHelpMessage({ code: id })
    : view.state === "confirmed" ? buildBookingConfirmedMessage(view) : buildBookingHelpMessage(view);
  const waLink = buildWaLink(whatsappNumber, message);

  return (
    <section className={styles.page}>
      <div className={`container ${styles.narrow}`}>
        <div role="status" className={`${styles.result} ${copy.tone}`}>
          <h1 className={styles.title}>{copy.title}</h1>
          <p>{copy.text}</p>
        </div>
        {view && (
          <dl className={styles.summary}>
            <div><dt>Booking ID</dt><dd className={styles.code}>{view.code}</dd></div>
            <div><dt>For</dt><dd>{view.title}<span>{view.detail}</span></dd></div>
            <div><dt>Seats</dt><dd>{view.seats}</dd></div>
            <div><dt>{PAID.includes(view.state) ? "Paid" : "Amount"}</dt><dd>{formatPriceINR(view.amountINR)}</dd></div>
          </dl>
        )}
        <div className={styles.actions}>
          {view?.retry && <Button disabled={opening} onClick={() => payAgain(view.retry!)}>{opening ? "Opening…" : "Try payment again"}</Button>}
          {view && (view.state === "expired" || (view.state === "not_completed" && !view.retry)) && <Button href={view.path}>Book again</Button>}
          {waLink && (view || missing || trouble) && (
            <Button href={waLink} external variant="whatsapp">
              <WhatsAppIcon className={styles.whatsappIcon} />
              {view?.state === "confirmed" ? "Send booking ID on WhatsApp" : "Get help on WhatsApp"}
            </Button>
          )}
        </div>
        {retryFailed && <p role="alert" className={styles.failure}>The payment page didn’t open. Check your internet and try again.</p>}
        {view?.state === "confirmed" && <p className={styles.help}>Take a screenshot of this page. Please carry an ID that shows your age.</p>}
      </div>
    </section>
  );
}
