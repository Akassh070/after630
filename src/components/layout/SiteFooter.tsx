import Image from "next/image";
import Link from "next/link";
import { siteCopy } from "@/content/site";
import { instagramHandle } from "@/lib/config";
import { getLiveSite } from "@/lib/site/repository";
import { formatWhatsappDisplay, getGreetingWaLink } from "@/lib/whatsapp";
import { getOpenTrips } from "@/lib/trips/repository";
import styles from "./SiteFooter.module.css";

export default async function SiteFooter() {
  const { whatsappNumber, instagramUrl, tagline } = await getLiveSite();
  const waLink = getGreetingWaLink(whatsappNumber);
  const showTrips = (await getOpenTrips()).length > 0;
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div>
            <Image
              src="/brand/after630-logo-white.svg"
              alt="After630"
              width={999}
              height={313}
              sizes="160px"
              className={styles.brand}
            />
            <p className={styles.tagline}>{tagline}</p>
            <div className={styles.social}>
              {waLink && whatsappNumber && (
                <a href={waLink} target="_blank" rel="noopener noreferrer" className={styles.contactLink}>
                  <span className={styles.contactLabel}>WhatsApp</span>
                  {formatWhatsappDisplay(whatsappNumber)}
                </a>
              )}
              {instagramUrl && (
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={styles.contactLink}>
                  <span className={styles.contactLabel}>Instagram</span>
                  {instagramHandle(instagramUrl)}
                </a>
              )}
              <a href={`mailto:${siteCopy.email}`} className={styles.contactLink}>
                <span className={styles.contactLabel}>Email</span>
                {siteCopy.email}
              </a>
            </div>
          </div>
          {siteCopy.footerColumns.map((column) => (
            <div key={column.heading} className={styles.column}>
              <h3>{column.heading}</h3>
              {column.links.filter((link) => showTrips || link.href !== "/trips").map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className={styles.bottom}>
          <span>© {new Date().getFullYear()} After630</span>
          <span>Registered business name: {siteCopy.registeredName}</span>
        </div>
      </div>
    </footer>
  );
}
