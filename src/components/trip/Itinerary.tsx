import Accordion from "@/components/ui/Accordion";
import type { Trip, TripItineraryDay } from "@/lib/trips/types";
import BrochureDownload from "./BrochureDownload";
import styles from "./trip.module.css";

export default function Itinerary({ days, brochure }: { days: TripItineraryDay[]; brochure?: Trip["brochure"] }) {
  if (days.length === 0) return null;

  // Open the first full day; travel legs carry a label instead of a day number.
  const firstDay = days.find((day) => !day.label) ?? days[0];
  const items = days.map((day) => ({
    id: `day-${day.day}`,
    title: (
      <span className={styles.dayTrigger}>
        <span className={styles.dayNumber}>{day.label ? "→" : day.day}</span>
        <span>
          <span className={styles.dayLabel}>{day.label ?? `Day ${day.day}`}</span>
          <span className={styles.dayTitle}>{day.title}</span>
        </span>
      </span>
    ),
    content: <p style={{ margin: 0 }}>{day.description}</p>,
    defaultOpen: day === firstDay,
  }));

  return (
    <section id="itinerary" className={styles.section}>
      <div className={styles.itineraryHead}>
        <div>
          <h2>What happens each day</h2>
        </div>
        <BrochureDownload brochure={brochure} variant="link" />
      </div>
      <Accordion items={items} showExpandAll />
    </section>
  );
}
