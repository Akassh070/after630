import type { Trip } from "@/lib/trips/types";
import styles from "./trip.module.css";

export default function Inclusions({ trip }: { trip: Trip }) {
  const hasContent = (trip.inclusions?.length ?? 0) > 0 || (trip.exclusions?.length ?? 0) > 0;
  if (!hasContent) return null;

  return (
    <section id="inclusions" className={styles.section}>
      <h2>What the price covers</h2>

      <div className={styles.incGrid}>
        {trip.inclusions && trip.inclusions.length > 0 && (
          <div className={styles.incBox}>
            <h3>Included</h3>
            <ul>
              {trip.inclusions.map((item) => (
                <li key={item}>
                  <b>✓</b> {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {trip.exclusions && trip.exclusions.length > 0 && (
          <div className={`${styles.incBox} ${styles.exclusion}`}>
            <h3>You pay for</h3>
            <ul>
              {trip.exclusions.map((item) => (
                <li key={item}>
                  <b>−</b> {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {trip.pending && trip.pending.length > 0 && (
        <div className={styles.pending}>
          <h3>Still being confirmed</h3>
          <ul>
            {trip.pending.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>Ask us for the latest before you pay.</p>
        </div>
      )}
    </section>
  );
}
