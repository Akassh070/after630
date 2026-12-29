import { getPublicEvents } from "@/lib/events/repository";
import { eventWord, upcomingEvents } from "@/lib/events/status";
import { resolveItem } from "@/lib/payments/items";
import styles from "./home.module.css";

/** Follows the next event: how to book it, or how to hear about it while no date is fixed. */
async function getSteps() {
  const next = upcomingEvents(await getPublicEvents())[0];
  const payable = next && await resolveItem({ kind: "event", slug: next.slug });
  return [
    ...(next ? [
      { title: "See the plan", text: `Check the date, place, price and what happens in the ${eventWord(next)}.` },
      {
        title: "Book your seat",
        text: payable
          ? "Pay online and get a booking ID right away. Or message us on WhatsApp."
          : "Message us on WhatsApp. Your seat is confirmed once we receive your payment.",
      },
    ] : [
      { title: "Message us on WhatsApp", text: "Say hi and tell us you’d like to come." },
      { title: "Get the date and book", text: "We send you the date, place, price and how to book as soon as the next evening is fixed." },
    ]),
    { title: "Come as you are", text: "Alone or with a friend. There’s nothing to prepare." },
  ];
}

export default async function HowItWorks() {
  const steps = await getSteps();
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
