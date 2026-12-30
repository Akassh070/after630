import type { Metadata } from "next";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EnquiryComposer from "@/components/contact/EnquiryComposer";
import { instagramHandle } from "@/lib/config";
import { getSite } from "@/lib/site/repository";
import { formatWhatsappDisplay, getGreetingWaLink } from "@/lib/whatsapp";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import InstagramIcon from "@/components/ui/InstagramIcon";
import MailIcon from "@/components/ui/MailIcon";
import { siteCopy } from "@/content/site";
import styles from "@/components/secondary/secondary.module.css";

export const metadata: Metadata = {
  title: "Contact Us on WhatsApp",
  description:
    "Message After630 on WhatsApp about the next evening in Ahmedabad, a booking or payment, a collaboration or a future trip. Or find us on Instagram.",
  alternates: { canonical: "/contact" },
};

const STEPS = [
  { kicker: "01", title: "You send a message.", text: "Your question opens in WhatsApp, already written. Check it and press send." },
  { kicker: "02", title: "We reply on WhatsApp.", text: "We answer your question. If a date or price isn’t fixed yet, we tell you that and message you when it is." },
  { kicker: "03", title: "You book if you want to.", text: "Pay on the event or trip page where that’s offered, or ask us for the payment details. Your seat is confirmed once your payment is received." },
];

export default async function ContactPage() {
  const { whatsappNumber, instagramUrl } = await getSite();
  const waLink = getGreetingWaLink(whatsappNumber);
  return (
    <>
      <section className={styles.contactHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
          <div className={styles.contactHeroGrid}>
            <div>
              <h1>Questions? Just ask.</h1>
              <p>
                Ask about the next evening in Ahmedabad, a booking, a collaboration or a future trip. Asking is free.
              </p>

              <div className={styles.contactMethods}>
                {waLink && whatsappNumber ? (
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
                      <h3>WhatsApp · {formatWhatsappDisplay(whatsappNumber)}</h3>
                      <p>The fastest way to ask a question. Opens WhatsApp in a new tab.</p>
                    </div>
                  </a>
                ) : null}
                {instagramUrl ? (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${styles.contactMethod} ${styles.contactMethodLink}`}
                  >
                    <span className={`${styles.methodIcon} ${styles.methodIconInstagram}`} aria-hidden="true">
                      <InstagramIcon />
                    </span>
                    <div>
                      <h3>Instagram · {instagramHandle(instagramUrl)}</h3>
                      <p>Photos from our evenings and news about the next one. Opens in a new tab.</p>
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

            <EnquiryComposer whatsappNumber={whatsappNumber} />
          </div>
        </div>
      </section>

      <section className={styles.contactFollow}>
        <div className="container">
          <h2 className="sectionTitle">What happens after you message us</h2>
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
