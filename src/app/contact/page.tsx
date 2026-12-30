import type { Metadata } from "next";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EnquiryComposer from "@/components/contact/EnquiryComposer";
import { instagramHandle, siteConfig } from "@/lib/config";
import { formatWhatsappDisplay, getGreetingWaLink } from "@/lib/whatsapp";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import InstagramIcon from "@/components/ui/InstagramIcon";
import MailIcon from "@/components/ui/MailIcon";
import { siteCopy } from "@/content/site";
import styles from "@/components/secondary/secondary.module.css";

export const metadata: Metadata = {
  title: "Contact Us on WhatsApp",
  description:
    "Ask the After630 team about the next community evening in Ahmedabad, collaborations or future trips. Message us on WhatsApp or find us on Instagram.",
  alternates: { canonical: "/contact" },
};

const STEPS = [
  { kicker: "01 / Ask", title: "Send us a message.", text: "Ask about the next evening, a collaboration or anything else." },
  { kicker: "02 / Details", title: "Get the date and price.", text: "We reply on WhatsApp and share the details as soon as they are fixed." },
  { kicker: "03 / Your seat", title: "Pay and you're in.", text: "We share the payment details, and your seat is confirmed in writing as soon as payment is received." },
];

export default function ContactPage() {
  const waLink = getGreetingWaLink(siteConfig.whatsappNumber);
  return (
    <>
      <section className={styles.contactHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
          <div className={styles.contactHeroGrid}>
            <div>
              <p className="eyebrow">Let&apos;s talk</p>
              <h1>Questions? Just ask.</h1>
              <p>
                Ask us about the next evening in Ahmedabad, a collaboration or a future trip.
              </p>

              <div className={styles.contactMethods}>
                {waLink && siteConfig.whatsappNumber ? (
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${styles.contactMethod} ${styles.contactMethodLink}`}
                  >
                    <span className={`${styles.methodIcon} ${styles.methodIconWhatsapp}`} aria-hidden="true">
                      <WhatsAppIcon />
                    </span>
                    <div>
                      <h3>WhatsApp · {formatWhatsappDisplay(siteConfig.whatsappNumber)}</h3>
                      <p>The fastest way to ask a question. Opens WhatsApp in a new tab.</p>
                    </div>
                  </a>
                ) : null}
                {siteConfig.instagramUrl ? (
                  <a
                    href={siteConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${styles.contactMethod} ${styles.contactMethodLink}`}
                  >
                    <span className={`${styles.methodIcon} ${styles.methodIconInstagram}`} aria-hidden="true">
                      <InstagramIcon />
                    </span>
                    <div>
                      <h3>Instagram · {instagramHandle(siteConfig.instagramUrl)}</h3>
                      <p>Community moments and announcements for the next evening. Opens in a new tab.</p>
                    </div>
                  </a>
                ) : null}
                <a href={`mailto:${siteCopy.email}`} className={`${styles.contactMethod} ${styles.contactMethodLink}`}>
                  <span className={styles.methodIcon} aria-hidden="true">
                    <MailIcon />
                  </span>
                  <div>
                    <h3>Email · {siteCopy.email}</h3>
                    <p>For anything you would rather write to us about.</p>
                  </div>
                </a>
              </div>
              <p className={styles.registered}>Registered business name: {siteCopy.registeredName}</p>
            </div>

            <EnquiryComposer whatsappNumber={siteConfig.whatsappNumber} />
          </div>
        </div>
      </section>

      <section className={styles.contactFollow}>
        <div className="container">
          <p className="eyebrow">What happens next</p>
          <h2 className="sectionTitle">Easy conversations. Clear next steps.</h2>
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
    </>
  );
}
