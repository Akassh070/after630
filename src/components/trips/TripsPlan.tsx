import styles from "@/components/secondary/secondary.module.css";

const STEPS = [
  { kicker: "01", title: "Come to an evening.", text: "Meet people in Ahmedabad first. You can come alone." },
  { kicker: "02", title: "Ask us to tell you.", text: "Send us a WhatsApp message. We’ll write back when a trip opens." },
  { kicker: "03", title: "Read it all, then decide.", text: "The trip page will show the dates, the price, what’s included and the plan for each day before you pay." },
];

/** Trips page while no trip is open: what someone can do in the meantime. */
export default function TripsPlan() {
  return (
    <section className={styles.contactFollow}>
      <div className="container">
        <h2 className="sectionTitle">What you can do until a trip opens</h2>
        <div className={styles.followGrid}>
          {STEPS.map((step) => (
            <div key={step.kicker} className={styles.followCard}>
              <span className={styles.followN}>{step.kicker}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
