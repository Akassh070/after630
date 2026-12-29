"use client";

import { useMemo, useState } from "react";
import Button from "@/components/ui/Button";
import { buildGeneralEnquiryMessage, buildWaLink } from "@/lib/whatsapp";
import styles from "@/components/secondary/secondary.module.css";

const EVENT = "The next community evening";
const HELP = "Help with a booking or payment";
const TRIP_TYPES = ["A group trip", "Private or customised group trip"];

export default function EnquiryComposer({ whatsappNumber }: { whatsappNumber: string | null }) {
  const [fields, setFields] = useState({ type: EVENT, name: "", destination: "", travellers: "", dates: "", message: "" });

  // Travel questions only make sense for a trip, so other enquiries skip them.
  const isTrip = TRIP_TYPES.includes(fields.type);
  const message = useMemo(() => buildGeneralEnquiryMessage(isTrip ? fields : { type: fields.type, name: fields.name, message: fields.message }),
    [fields, isTrip],
  );
  const waLink = buildWaLink(whatsappNumber, message);

  function update<K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className={styles.contactCard}>
      <div className={styles.formHead}>
        <h2>Send us a message</h2>
      </div>

      <div className={styles.formSection}>
        <label htmlFor="enquiry-type">What can we help you with?</label>
        <select id="enquiry-type" className={styles.formControl} value={fields.type} onChange={(e) => update("type", e.target.value)}>
          <option>{EVENT}</option>
          {TRIP_TYPES.map((type) => <option key={type}>{type}</option>)}
          <option>{HELP}</option>
          <option>Brand partnership</option>
          <option>General question</option>
        </select>
      </div>

      <div className={styles.formSection}>
        <label htmlFor="enquiry-name">Your name (optional)</label>
        <input
          id="enquiry-name"
          className={styles.formControl}
          placeholder="How should we address you?"
          value={fields.name}
          onChange={(e) => update("name", e.target.value)}
        />
      </div>

      {isTrip && (
        <>
          <div className={styles.formSection}>
            <label htmlFor="enquiry-travellers">Travellers (optional)</label>
            <select
              id="enquiry-travellers"
              className={styles.formControl}
              value={fields.travellers}
              onChange={(e) => update("travellers", e.target.value)}
            >
              <option value="">Select count</option>
              <option>1</option>
              <option>2</option>
              <option>3–5</option>
              <option>6+</option>
            </select>
          </div>

          <div className={styles.formSection}>
            <label htmlFor="enquiry-destination">Trip / destination</label>
            <input
              id="enquiry-destination"
              className={styles.formControl}
              placeholder="Where would you like to go?"
              value={fields.destination}
              onChange={(e) => update("destination", e.target.value)}
            />
          </div>

          <div className={styles.formSection}>
            <label htmlFor="enquiry-dates">Preferred travel dates</label>
            <input
              id="enquiry-dates"
              className={styles.formControl}
              placeholder="e.g. a long weekend"
              value={fields.dates}
              onChange={(e) => update("dates", e.target.value)}
            />
          </div>
        </>
      )}

      <div className={styles.formSection}>
        <label htmlFor="enquiry-message">Anything else?</label>
        <textarea
          id="enquiry-message"
          className={styles.formControl}
          rows={3}
          placeholder={fields.type === HELP ? "Your booking ID, and what went wrong" : "Tell us what you'd like to know…"}
          value={fields.message}
          onChange={(e) => update("message", e.target.value)}
        />
      </div>

      <div className={styles.formActions}>
        {waLink && (
          <Button href={waLink} external variant="whatsapp">
            Send on WhatsApp ↗
          </Button>
        )}
      </div>
      <p style={{ fontSize: 10, color: "var(--color-muted)", marginTop: 6, lineHeight: 1.8 }}>
        Opens WhatsApp with your details filled in. Send it and our team will reply there.
      </p>
    </div>
  );
}
