import type { Metadata } from "next";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Button from "@/components/ui/Button";
import { getSite } from "@/lib/site/repository";
import { getGreetingWaLink } from "@/lib/whatsapp";
import FaqExplorer from "@/components/faq/FaqExplorer";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbSchema, faqSchema } from "@/lib/structured-data";
import styles from "@/components/secondary/secondary.module.css";

export const metadata: Metadata = {
  title: "FAQs: Evenings, Booking & Trips",
  description:
    "Can I come alone? Is it a dating event? How do refunds work? Answers about After630’s evenings in Ahmedabad, booking, payment and group trips.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const { whatsappNumber, faq } = await getSite();
  const waLink = getGreetingWaLink(whatsappNumber);
  return (
    <>
      <JsonLd
        data={[
          faqSchema(faq),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "FAQs", path: "/faq" },
          ]),
        ]}
      />
      <section className={styles.faqHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "FAQs" }]} />
          <h1>Before you come</h1>
          <p className="sectionText" style={{ marginInline: "auto" }}>
            What people ask us about the evenings, booking, refunds and trips.
          </p>
        </div>
      </section>
      <FaqExplorer faq={faq} />
      <section className={styles.faqBottomCta}>
        <div className="container">
          <h2 className="sectionTitle">Didn’t find your answer?</h2>
          <div className={styles.faqBottomActions}>
            <Button href={waLink ?? "/contact"} external={Boolean(waLink)} variant="whatsapp">
              Ask on WhatsApp ↗
            </Button>
            <Button href="/events" variant="ghost">
              See our evenings ↗
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
