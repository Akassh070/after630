import type { Metadata } from "next";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/lib/config";
import { getGreetingWaLink } from "@/lib/whatsapp";
import FaqExplorer from "@/components/faq/FaqExplorer";
import JsonLd from "@/components/seo/JsonLd";
import { faqItems } from "@/content/faq";
import { breadcrumbSchema, faqSchema } from "@/lib/structured-data";
import styles from "@/components/secondary/secondary.module.css";

export const metadata: Metadata = {
  title: "FAQs about community events and group trips",
  description:
    "How to join local gatherings and group trips: joining solo, booking on WhatsApp, what the price includes, payments, changes and what to pack. Answers before you book.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const waLink = getGreetingWaLink(siteConfig.whatsappNumber);
  return (
    <>
      <JsonLd
        data={[
          faqSchema(faqItems),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "FAQs", path: "/faq" },
          ]),
        ]}
      />
      <section className={styles.faqHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "FAQs" }]} />
          <p className="eyebrow" style={{ display: "block" }}>
            Good to know before you go
          </p>
          <h1>Questions? We have answers.</h1>
          <p className="sectionText" style={{ marginInline: "auto" }}>
            Find answers about local gatherings, group trips and travel enquiries.
          </p>
        </div>
      </section>
      <FaqExplorer />
      <section className={styles.faqBottomCta}>
        <div className="container">
          <p className="eyebrow">Still have a question?</p>
          <h2 className="sectionTitle">Talk to us, or keep exploring.</h2>
          <div className={styles.faqBottomActions}>
            <Button href={waLink ?? "/contact"} external={Boolean(waLink)} variant="whatsapp">
              Ask on WhatsApp ↗
            </Button>
            <Button href="/events" variant="ghost">
              See our community ↗
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
