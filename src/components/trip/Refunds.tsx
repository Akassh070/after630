import Link from "next/link";
import { refundTiers, refundDeductionNote } from "@/content/legal/cancellation";
import styles from "./trip.module.css";

/** The policy's own refund table, so the trip page can never say something different. */
export default function Refunds({ policyUrl = "/cancellation-refunds" }: { policyUrl?: string }) {
  return (
    <section id="refunds" className={styles.section}>
      <h2>If your plans change</h2>
      <p>Cancel in writing on WhatsApp. The refund depends on how long is left before departure.</p>
      <dl className={styles.refunds}>
        {refundTiers.map(([when, refund]) => (
          <div key={when}>
            <dt>{when}</dt>
            <dd>{refund.endsWith("%") ? `${refund} back` : refund}</dd>
          </div>
        ))}
      </dl>
      <p>
        {refundDeductionNote} <Link href={policyUrl} className={styles.inlineLink}>Read the full policy</Link>
      </p>
    </section>
  );
}
