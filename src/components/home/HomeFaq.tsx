import Accordion from "@/components/ui/Accordion";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/lib/config";
import { getGreetingWaLink } from "@/lib/whatsapp";
import { homeFaqItems } from "@/content/faq";
import styles from "./home.module.css";

export default function HomeFaq() {
  const waLink = getGreetingWaLink(siteConfig.whatsappNumber);
  const items = homeFaqItems.map((item, index) => ({
    id: `home-faq-${index}`,
    title: item.question,
    content: <p style={{ margin: 0 }}>{item.answer}</p>,
    defaultOpen: index === 0,
  }));

  return (
    <section id="faq" className={styles.faq}>
      <div className={`container ${styles.faqGrid}`}>
        <div className={styles.faqCopy}>
          <h2 className="sectionTitle">Before you ask</h2>
          <p className="sectionText">
            Can&apos;t find your answer? Message us, no payment needed to ask.
          </p>
          <div className={styles.faqActions}>
            <Button href="/faq" variant="ghost">
              See all FAQs ↗
            </Button>
            <Button href={waLink ?? "/contact"} external={Boolean(waLink)} variant="whatsapp">
              Ask on WhatsApp ↗
            </Button>
          </div>
        </div>
        <Accordion items={items} />
      </div>
    </section>
  );
}
