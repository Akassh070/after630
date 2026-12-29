"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import {
  departureTakesPayment,
  formatDepartureDate,
  formatPriceINR,
  getAvailableDepartures,
  getEnquiryMode,
  getStartingPriceINR,
  tripStatus,
  type EnquiryMode,
} from "@/lib/trips/availability";
import {
  buildAlternateDatesMessage,
  buildFutureDatesMessage,
  buildTripEnquiryMessage,
  buildWaLink,
  shortDestination,
} from "@/lib/whatsapp";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import type { Trip } from "@/lib/trips/types";
import { useSeatsLeft } from "@/components/booking/useSeatsLeft";
import { seatsLeftText } from "@/components/booking/EventPay";
import OpenBookings from "@/components/booking/OpenBookings";
import DepartureFromUrl from "./DepartureFromUrl";
import BrochureDownload from "./BrochureDownload";
import styles from "./trip.module.css";

const MODE_COPY: Record<EnquiryMode, { tag: string; help: string }> = {
  enquire: { tag: "Booking open", help: "Message us on WhatsApp to check availability. Your seat is confirmed once payment is received." },
  scheduled: { tag: "Dates announced", help: "Ask us on WhatsApp about availability and pickup details." },
  "future-dates": { tag: "New dates coming", help: "The next departure for this trip will be announced soon. Message us to hear first." },
  "sold-out": { tag: "Sold out", help: "This departure is full. Ask us about other dates or similar trips." },
  postponed: { tag: "Postponed", help: "This trip's dates are being revised. Ask us for the latest update." },
  cancelled: { tag: "Cancelled", help: "This departure will not run. Ask us about alternative journeys." },
  completed: { tag: "Completed", help: "This journey has already taken place." },
};

export default function EnquirySection({ trip, whatsappNumber }: { trip: Trip; whatsappNumber: string | null }) {
  const router = useRouter();
  const mode = getEnquiryMode(trip);
  const scheduleOnly = mode === "scheduled";
  const canEnquire = mode === "enquire" || scheduleOnly;
  const departures = getAvailableDepartures(trip);

  const [firstDeparture] = departures;
  const [firstOrigin] = firstDeparture?.origins ?? [];
  const [firstPackage] = firstOrigin?.packages ?? [];
  const hasFixedPackage = departures.length === 1
    && firstDeparture.origins.length === 1
    && firstOrigin.packages.length === 1;

  const [departureId, setDepartureId] = useState(hasFixedPackage ? firstDeparture.id : "");
  const [originCity, setOriginCity] = useState(hasFixedPackage ? firstOrigin.city : "");
  const [packageId, setPackageId] = useState(hasFixedPackage ? firstPackage.id : "");
  const [travellers, setTravellers] = useState(1);

  const selectedDeparture = departures.find((d) => d.id === departureId);
  const origins = selectedDeparture?.origins ?? [];
  const selectedOrigin = origins.find((o) => o.city === originCity);
  const packages = selectedOrigin?.packages ?? [];
  const selectedPackage = packages.find((p) => p.id === packageId);

  const pricePerPerson = selectedPackage?.priceINR ?? getStartingPriceINR(trip);
  const totalPrice = selectedPackage?.priceINR !== undefined ? selectedPackage.priceINR * travellers : undefined;
  // Some date here can be paid for online. The server decides if it's still open (hence no clock: 0).
  const takesPayment = departures.some((departure) => departureTakesPayment(trip, departure, 0));
  const dateTakesPayment = Boolean(selectedDeparture && departureTakesPayment(trip, selectedDeparture, 0));
  const seatsLeft = useSeatsLeft(dateTakesPayment
    ? `kind=trip&slug=${encodeURIComponent(trip.slug)}&departure=${encodeURIComponent(departureId)}` : null);
  const payHref = dateTakesPayment && selectedOrigin && selectedPackage?.priceINR
    && seatsLeft !== null && (seatsLeft === undefined || seatsLeft >= travellers)
    ? `/trips/${trip.slug}/book?${new URLSearchParams({
      departure: departureId, city: selectedOrigin.city, package: selectedPackage.id, seats: String(travellers),
    })}` : null;
  const { days, nights } = trip.duration ?? {};
  const durationText = days ? (nights ? `${days} days / ${nights} nights` : `${days} days`) : null;

  function computeMessage(): string | null {
    if (canEnquire) {
      if (!scheduleOnly && (!selectedDeparture || !selectedOrigin || !selectedPackage)) return null;
      return buildTripEnquiryMessage({
        tripTitle: trip.title,
        destination: shortDestination(trip.destinations),
        departureDate: selectedDeparture && formatDepartureDate(selectedDeparture.localDate, selectedDeparture.endDate),
        originCity: selectedOrigin?.city,
      });
    }
    if (mode === "future-dates") return buildFutureDatesMessage(trip.title);
    if (mode === "sold-out" || mode === "postponed" || mode === "cancelled") return buildAlternateDatesMessage(trip.title);
    return null; // completed — no enquiry message
  }

  const message = computeMessage();

  // The official number is built into the site, so waLink is normally always
  // set; without one, the buttons fall back to the Contact page.
  const waLink = message ? buildWaLink(whatsappNumber, message) : null;
  const copy = MODE_COPY[mode];

  const whatsappLabel = (
    <>
      <WhatsAppIcon className={styles.whatsappIcon} />
      Enquire on WhatsApp
    </>
  );

  const ctaLabel =
    canEnquire
      ? whatsappLabel
      : mode === "future-dates"
        ? "Get notified on WhatsApp ↗"
        : "Ask about other dates ↗";

  const mobileCtaLabel =
    mode === "completed"
      ? "See experiences"
      : canEnquire
        ? whatsappLabel
        : mode === "future-dates"
          ? "Get notified ↗"
          : "Other dates ↗";

  function chooseDeparture(id: string) {
    setDepartureId(id);
    setOriginCity("");
    setPackageId("");
  }

  const departurePicker = (
    <fieldset className={styles.datePicker}>
      <legend>Choose your date</legend>
      {departures.map((departure) => (
        <label key={departure.id} className={styles.dateOption}>
          <input
            type="radio"
            name="departure"
            value={departure.id}
            checked={departureId === departure.id}
            onChange={() => chooseDeparture(departure.id)}
          />
          <span>
            <strong>{formatDepartureDate(departure.localDate, departure.endDate)}</strong>
            {departure.note && <span className={styles.dateNote}>{departure.note}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );

  // The sticky bar says which date you're asking about, and sends you to the
  // choices first if you haven't picked one.
  const needsDate = canEnquire && !departureId;

  const bookingRef = useRef<HTMLDivElement>(null);
  const [cardVisible, setCardVisible] = useState(true);
  useEffect(() => {
    const node = bookingRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    // Ignore the bottom of the screen: a card only peeking in there doesn't show
    // its dates yet, so the bar stays until the card is properly in view.
    const observer = new IntersectionObserver(([entry]) => setCardVisible(entry.isIntersecting), {
      rootMargin: "0px 0px -45% 0px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {canEnquire && !hasFixedPackage && (
        <Suspense fallback={null}>
          <DepartureFromUrl
            onDeparture={(id) => {
              if (departures.some((departure) => departure.id === id)) chooseDeparture(id);
            }}
          />
        </Suspense>
      )}
      <aside id="book" className={styles.booking} ref={bookingRef} aria-label="Book this trip">
        <div className={styles.bookingTop}>
          <span className={styles.bookingTag}>{copy.tag}</span>
          {mode === "enquire" || (scheduleOnly && pricePerPerson !== undefined) ? (
            <>
              <div className={styles.bookingLabel}>{hasFixedPackage || scheduleOnly ? "Price per person" : "Starting from"}</div>
              <div className={styles.bookingPrice}>
                {formatPriceINR(pricePerPerson)}
              </div>
            </>
          ) : (
            <>
              <div className={styles.bookingLabel}>Price</div>
              <div className={styles.bookingPrice}>On request</div>
            </>
          )}
          <p className={styles.bookingCopy}>
            {takesPayment ? "Pay online to book your seat, or ask us anything on WhatsApp first." : copy.help}
          </p>
          {takesPayment && trip.ageLimit && (
            <p className={styles.bookingCopy} aria-live="polite">
              <strong>Ages {trip.ageLimit.min} to {trip.ageLimit.max} only.</strong>{" "}
              {!selectedDeparture ? "" : !dateTakesPayment || seatsLeft === null ? "Message us on WhatsApp to book this date."
                : seatsLeft === undefined ? "" : seatsLeftText(seatsLeft)}
            </p>
          )}
          {takesPayment && <OpenBookings path={`/trips/${trip.slug}`} />}
        </div>

        {mode === "enquire" && (
          <div className={styles.bookingFields}>
            {hasFixedPackage ? (
              // One departure, one pickup city, one package: nothing to choose,
              // so show the facts instead of single-option dropdowns (and keep
              // the price in one place, above).
              <dl className={styles.bookingSummary}>
                <div>
                  <dt>Dates</dt>
                  <dd>{formatDepartureDate(firstDeparture.localDate, firstDeparture.endDate)}</dd>
                </div>
                <div>
                  <dt>Pickup</dt>
                  <dd>{firstOrigin.city}</dd>
                </div>
                {durationText && (
                  <div>
                    <dt>Duration</dt>
                    <dd>{durationText}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <>
              {departurePicker}

              <div className={styles.fieldGroup}>
                <label className={styles.fieldTitle} htmlFor="origin-select">
                  Travel from
                </label>
                <select
                  id="origin-select"
                  className={styles.selectField}
                  value={originCity}
                  disabled={!selectedDeparture}
                  onChange={(e) => {
                    setOriginCity(e.target.value);
                    setPackageId("");
                  }}
                >
                  {!hasFixedPackage && (
                    <option value="">{selectedDeparture ? "Select origin city" : "Choose a departure first"}</option>
                  )}
                  {origins.map((o) => (
                    <option key={o.city} value={o.city}>
                      {o.city}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldTitle} htmlFor="package-select">
                  Package
                </label>
                <select
                  id="package-select"
                  className={styles.selectField}
                  value={packageId}
                  disabled={!selectedOrigin}
                  onChange={(e) => setPackageId(e.target.value)}
                >
                  {!hasFixedPackage && (
                    <option value="">{selectedOrigin ? "Select a package" : "Choose an origin first"}</option>
                  )}
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatPriceINR(p.priceINR)}
                    </option>
                  ))}
                </select>
              </div>
              </>
            )}

            <div className={styles.fieldGroup}>
              <span className={styles.fieldTitle}>Travellers</span>
              <div className={styles.stepper}>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  disabled={travellers <= 1}
                  aria-label="Decrease traveller count"
                  onClick={() => setTravellers((n) => Math.max(1, n - 1))}
                >
                  −
                </button>
                <span className={styles.stepperValue} aria-live="polite">
                  {travellers}
                </span>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  disabled={travellers >= 12}
                  aria-label="Increase traveller count"
                  onClick={() => setTravellers((n) => Math.min(12, n + 1))}
                >
                  +
                </button>
              </div>
            </div>

            {totalPrice !== undefined && travellers > 1 && (
              <div className={styles.bookingTotal} aria-live="polite">
                <span>
                  Total for {travellers} travellers
                </span>
                <strong>{formatPriceINR(totalPrice)}</strong>
              </div>
            )}

            {takesPayment && (payHref
              ? <Button href={payHref} fullWidth className={styles.bookingPrimaryCta}>Pay online</Button>
              : <Button fullWidth disabled className={styles.bookingPrimaryCta}>Pay online</Button>)}

            {message ? (
              <Button
                href={waLink ?? "/contact"}
                external={Boolean(waLink)}
                variant="primary"
                fullWidth
                className={`${styles.bookingPrimaryCta} ${styles.whatsappCta}`}
              >
                {ctaLabel}
              </Button>
            ) : (
              <Button variant="primary" fullWidth disabled className={`${styles.bookingPrimaryCta} ${styles.whatsappCta}`}>
                {ctaLabel}
              </Button>
            )}
            <p className={styles.bookingHelp}>
              {message
                ? takesPayment ? "Asking on WhatsApp is free. It doesn’t reserve a seat."
                  : "Opens WhatsApp. Tap Send to enquire. No payment required to ask questions."
                : "Choose a departure, origin and package to continue."}
            </p>

            <div className={styles.bookingBenefits}>
              <span>
                <b>✓</b> Ask anything on WhatsApp first
              </span>
              <span>
                <b>✓</b> {takesPayment ? "Pay by UPI, card or net banking" : "Payment details shared by our team"}
              </span>
              <span>
                <b>✓</b> Written confirmation of your seat
              </span>
            </div>
          </div>
        )}

        {(mode === "future-dates" || scheduleOnly) && (
          <div className={styles.bookingFields}>
            {scheduleOnly && departurePicker}
            <p style={{ fontSize: 14, color: "var(--color-muted)", margin: "0 0 14px", lineHeight: 1.7 }}>
              {scheduleOnly
                ? "Your date is added to the message. We’ll confirm whether seats are available. An enquiry doesn’t reserve a seat."
                : "Message us for dates, pickup details and pricing. This enquiry does not reserve a seat."}
            </p>
            <Button
              href={waLink ?? "/contact"}
              external={Boolean(waLink)}
              variant="primary"
              fullWidth
              className={scheduleOnly ? styles.whatsappCta : undefined}
            >
              {ctaLabel}
            </Button>
          </div>
        )}

        {(mode === "sold-out" || mode === "postponed" || mode === "cancelled") && (
          <div className={styles.bookingFields}>
            <StatusBadge status={tripStatus(trip)} />
            <p style={{ fontSize: 14, color: "var(--color-muted)", marginTop: 12 }}>
              This departure isn&apos;t open for booking right now. Explore other journeys, or ask us about
              alternate dates for this one.
            </p>
            <Button href="/trips" variant="primary" fullWidth style={{ marginTop: 14 }}>
              Explore other trips ↗
            </Button>
            <Button
              href={waLink ?? "/contact"}
              external={Boolean(waLink)}
              variant="outline"
              fullWidth
              style={{ marginTop: 10 }}
            >
              {ctaLabel}
            </Button>
          </div>
        )}

        {mode === "completed" && (
          <div className={styles.bookingFields}>
            <StatusBadge status={tripStatus(trip)} />
            <p style={{ fontSize: 14, color: "var(--color-muted)", marginTop: 12 }}>
              This journey has already taken place. Take a look at past experiences, or explore upcoming trips.
            </p>
            <Button href="/experiences" variant="primary" fullWidth style={{ marginTop: 14 }}>
              See past experiences ↗
            </Button>
            <Link href="/trips" className="btnGhost" style={{ marginTop: 14, display: "inline-flex" }}>
              Explore upcoming trips ↗
            </Link>
          </div>
        )}

        {trip.brochure && (
          <div className={styles.bookingBrochure}>
            <BrochureDownload brochure={trip.brochure} />
          </div>
        )}

        <div className={styles.policyLinks}>
          <Link href={trip.policyUrls?.terms ?? "/terms"}>Terms &amp; Conditions</Link>
          <Link href={trip.policyUrls?.cancellation ?? "/cancellation-refunds"}>Cancellation &amp; Refunds</Link>
        </div>
      </aside>

      <div className={`${styles.mobileBooking} ${!cardVisible ? styles.show : ""}`}>
        <div>
          <span>
            {selectedDeparture
              ? formatDepartureDate(selectedDeparture.localDate, selectedDeparture.endDate)
              : needsDate ? "Pick a date to enquire" : copy.tag}
          </span>
          <strong>
            {formatPriceINR(canEnquire ? pricePerPerson : undefined)}
          </strong>
        </div>
        {waLink && !needsDate ? (
          payHref ? (
            <div className={styles.mobileBookingPair}>
              <Button href={payHref}>Pay online</Button>
              <Button href={waLink} external variant="whatsapp" aria-label="Enquire on WhatsApp">
                <WhatsAppIcon className={styles.whatsappIcon} />
              </Button>
            </div>
          ) : <Button
            href={waLink}
            external
            variant="primary"
            className={`${styles.mobileBookingBtn} ${canEnquire ? styles.whatsappCta : ""}`}
          >
            {mobileCtaLabel}
          </Button>
        ) : (
          <button
            type="button"
            className={styles.mobileBookingBtn}
            onClick={() => {
              if (mode === "completed") router.push("/experiences");
              else if (message && !needsDate) router.push("/contact");
              else bookingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            {needsDate ? "Choose date" : mobileCtaLabel}
          </button>
        )}
      </div>
    </>
  );
}
