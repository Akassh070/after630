import styles from "./home.module.css";

const steps = [
  { title: "Message us on WhatsApp", text: "Say hi and tell us you’d like to come." },
  { title: "We’ll send you the date", text: "As soon as the next evening is fixed, you get the date, place and price." },
  {
    title: "Come as you are",
    text: "Alone or with a friend. You don’t need to know anyone or prepare anything.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className={styles.how}>
      <div className="container">
        <h2 className="sectionTitle">How to join</h2>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className={styles.stepNum} aria-hidden="true">{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
