import Image from "next/image";
import Accordion from "@/components/ui/Accordion";
import Button from "@/components/ui/Button";
import Breadcrumb from "@/components/ui/Breadcrumb";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import type { CommunityEvent, EventDetails } from "@/content/events";
import { siteConfig } from "@/lib/config";
import { eventStatus, lastGathering, publicEvents } from "@/lib/events/repository";
import { buildEventEnquiryMessage, buildWaLink } from "@/lib/whatsapp";
import NextEveningButton from "./NextEveningButton";
import { EventFactsBox, formatEventDate, formatEventPrice, formatEventTime } from "./EventFactsBox";
import styles from "./events.module.css";

/**
 * The page of an event people can still come to. It answers, in this order:
 * when/where/how much, what is it, what's included, what happens when, is it
 * for me, how do I get a seat, what if I cancel.
 */
export default function UpcomingEventDetails({ event, details }: { event: CommunityEvent; details: EventDetails }) {
  const status = eventStatus(event);
  const isOpen = status === "Coming soon";
  const waLink = buildWaLink(siteConfig.whatsappNumber, buildEventEnquiryMessage(event.title));
  const last = lastGathering(publicEvents);
  const joinButton = isOpen
    ? <Button href={waLink ?? "/contact"} external={Boolean(waLink)} variant="whatsapp">
      <WhatsAppIcon className={styles.whatsappIcon} />
      Join on WhatsApp
    </Button>
    : <NextEveningButton />;

  return <>
    <section className={`${styles.band} ${styles.soft} ${styles.eventTop}`}>
      <div className="container">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Community", href: "/events" }, { label: event.title }]} />
        <div className={styles.split}>
          <div>
            <h1 className={`sectionTitle ${styles.pageTitle}`}>{event.title}</h1>
            <p className={styles.summary}>{details.summary}</p>
            {!isOpen && <p className={styles.statusRow}><strong className={styles.status}>{status}</strong></p>}
            <EventFactsBox event={event} withMap />
            <div className={styles.actions}>{joinButton}</div>
          </div>
          <Image
            src={event.cover.src}
            alt={event.cover.alt}
            className={`${styles.photo} ${styles.cover}`}
            width={960}
            height={640}
            sizes="(max-width: 850px) 100vw, 50vw"
            priority
          />
        </div>
      </div>
    </section>

    <section className={styles.band} id="included">
      <div className={`container ${styles.includedGrid}`}>
        <div>
          <h2 className={styles.blockTitle}>What you get for {formatEventPrice(event)}</h2>
          <ul className={styles.checkList}>
            {details.included.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}
          </ul>
        </div>
        <div>
          <h2 className={styles.blockTitle}>Not included</h2>
          <ul className={`${styles.checkList} ${styles.notIncluded}`}>
            {details.notIncluded.map((item) => <li key={item}><span aria-hidden="true">✕</span>{item}</li>)}
          </ul>
        </div>
      </div>
    </section>

    <section className={`${styles.band} ${styles.soft}`} id="plan">
      <div className="container">
        <h2 className="sectionTitle">What happens, and when</h2>
        <ol className={styles.timeline}>
          {details.plan.map(({ time, title, text }) => (
            <li key={title}>
              <span className={styles.time}>{time}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section className={styles.band} id="good-to-know">
      <div className={`container ${styles.includedGrid}`}>
        <div>
          <h2 className={styles.blockTitle}>Good to know</h2>
          <ul className={styles.checkList}>
            <li><span aria-hidden="true">✓</span>About {event.capacity} people come.</li>
            {details.goodToKnow.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}
          </ul>
        </div>
        <div>
          <h2 className={styles.blockTitle}>How to get your seat</h2>
          <ol className={styles.numberList}>
            {details.booking.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <h2 className={`${styles.blockTitle} ${styles.refundTitle}`}>If you can’t come</h2>
          <p className={styles.plainText}>{details.refund}</p>
        </div>
      </div>
    </section>

    {last?.recap && <section className={styles.night} id="last-evening">
      <div className="container">
        <h2 className="sectionTitle">See our last evening</h2>
        <ul className={`${styles.lastGatheringPhotos} ${styles.photoRow}`}>
          {last.recap.highlights.map((photo) => (
            <li key={photo.src}>
              <Image src={photo.src} alt={photo.alt} width={1200} height={2133} sizes="(max-width: 850px) 25vw, 280px" />
            </li>
          ))}
        </ul>
        <p className="sectionText">Photos from {last.title}.</p>
        <Button href={`/events/${last.slug}#recap`} variant="ghost" inverted>See all photos &amp; video</Button>
      </div>
    </section>}

    {event.faq.length > 0 && <section className={styles.band}>
      <div className="container">
        <h2 className="sectionTitle">Questions people ask</h2>
        <Accordion items={event.faq.map(([title, content]) => ({ id: title, title, content }))} />
      </div>
    </section>}

    <section className={`${styles.band} ${styles.soft} ${styles.center} ${styles.closing}`}>
      <div className="container">
        <h2 className="sectionTitle">{isOpen ? "Want to come?" : "Want to come next time?"}</h2>
        <p className="sectionText">
          {isOpen ? "Send us a message. Asking is free and doesn’t reserve a seat." : "Message us and we’ll tell you about the next evening."}
        </p>
        <div className={styles.actions}>{joinButton}</div>
      </div>
    </section>

    {/* Phones: the date, price and button stay on screen. WhatsAppFloat hides when this is on the page. */}
    {isOpen && <div className={styles.phoneBar} data-phone-bar>
      <div>
        <span>{formatEventDate(event, "short")}, {formatEventTime(event.startsAt!)}</span>
        <strong>{formatEventPrice(event)}</strong>
      </div>
      {joinButton}
    </div>}
  </>;
}
