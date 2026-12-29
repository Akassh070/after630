import type { Trip } from "@/lib/trips/types";
import styles from "./trip.module.css";

export default function Overview({ trip }: { trip: Trip }) {
  return (
    <section id="overview" className={styles.section}>
      <h2>About this trip</h2>
      {trip.announcement && (
        <p>
          <strong>{trip.announcement.title}</strong> {trip.announcement.text}
        </p>
      )}
      {/* Blank lines in `description` separate paragraphs. */}
      {(trip.description || trip.blurb)
        .split(/\n\s*\n/)
        .filter(Boolean)
        .map((paragraph) => (
          <p key={paragraph.slice(0, 40)}>{paragraph}</p>
        ))}

      {trip.audience && trip.audience.length > 0 && (
        <div className={styles.audience}>
          <h3>Is this trip for you?</h3>
          <ul>
            {trip.audience.map((item) => (
              <li key={item}>
                <b aria-hidden="true">✓</b> {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
