import type { CommunityEvent } from "@/content/events";
import styles from "./events.module.css";

const IST = "Asia/Kolkata";

/** "Sunday, 17 January", or "Sun, 17 Jan" when short. */
export function formatEventDate({ startsAt }: CommunityEvent, size: "long" | "short" = "long") {
  return new Date(startsAt!).toLocaleDateString("en-IN", { weekday: size, day: "numeric", month: size, timeZone: IST });
}

/** "6:30 pm", in IST. */
export function formatEventTime(instant: string) {
  return new Date(instant).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST });
}

export function formatEventPrice({ priceINR }: CommunityEvent) {
  return priceINR === 0 ? "Free entry" : `₹${priceINR!.toLocaleString("en-IN")}`;
}

/**
 * When, where and how much, for an event with a confirmed date and time.
 * In the booking card it adds a map link, and leaves out the price shown above it.
 */
export function EventFactsBox({ event, inCard = false }: { event: CommunityEvent; inCard?: boolean }) {
  const { startsAt, endsAt, venue } = event;
  const mapUrl = event.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue}, ${event.city}`)}`;
  return (
    <dl className={styles.facts}>
      <div>
        <dt>When</dt>
        <dd>
          <time dateTime={startsAt}>{formatEventDate(event)}</time>
          <span>{formatEventTime(startsAt!)} to {formatEventTime(endsAt!)}</span>
        </dd>
      </div>
      <div>
        <dt>Where</dt>
        <dd>
          {venue}
          {inCard && <a href={mapUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>}
        </dd>
      </div>
      {!inCard && <div>
        <dt>Price</dt>
        <dd>{formatEventPrice(event)}{event.priceINR !== 0 && <span>per person</span>}</dd>
      </div>}
    </dl>
  );
}
