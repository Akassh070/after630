import Accordion from "@/components/ui/Accordion";
import type { Trip } from "@/lib/trips/types";
import styles from "./trip.module.css";

function Entries({ entries }: { entries: { label: string; value: string }[] }) {
  return (
    <dl className={styles.entries}>
      {entries.map((entry) => (
        <div key={entry.label}>
          <dt>{entry.label}</dt>
          <dd>{entry.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function Logistics({ trip }: { trip: Trip }) {
  const entries = trip.travelStay ?? [];
  const packing = trip.packing ?? [];
  if (entries.length === 0 && packing.length === 0) return null;

  return (
    <section id="logistics" className={styles.section}>
      <h2>{packing.length > 0 ? "Pickup and packing" : "Travel details"}</h2>
      {entries.length > 0 && <Entries entries={entries} />}
      {packing.length > 0 && (
        <Accordion
          items={[
            {
              id: "packing",
              title: "What to pack",
              content: (
                <>
                  <Entries entries={packing} />
                  {trip.packingNote && <p className={styles.packingNote}>{trip.packingNote}</p>}
                </>
              ),
            },
          ]}
        />
      )}
    </section>
  );
}
