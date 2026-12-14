"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import styles from "./events.module.css";

export default function StoryGame({ situations, moods }: { situations: string[]; moods: string[] }) {
  const [pair, setPair] = useState(0);
  const total = situations.length * moods.length;
  if (!total) return null;

  return (
    <section className={styles.night}>
      <div className={`container ${styles.split}`}>
        <div>
          <h2 className="sectionTitle">Pick two chits.</h2>
          <p className="sectionText">One gives you a situation. The other sets the mood. What happens next is up to your group.</p>
          {total > 1 && <Button inverted onClick={() => setPair((pair + 1 + Math.floor(Math.random() * (total - 1))) % total)}>
            Draw another pair ↻
          </Button>}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div className={styles.paper}><small className="eyebrow">Situation</small>{situations[Math.floor(pair / moods.length)]}</div>
          <div className={styles.paper}><small className="eyebrow">Mood</small>{moods[pair % moods.length]}</div>
        </div>
      </div>
    </section>
  );
}
