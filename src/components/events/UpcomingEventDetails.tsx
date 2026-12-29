import Link from "next/link";
import Accordion from "@/components/ui/Accordion";
import Button from "@/components/ui/Button";
import Breadcrumb from "@/components/ui/Breadcrumb";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { EventPayButton, EventPayNote } from "@/components/booking/EventPay";
import OpenBookings from "@/components/booking/OpenBookings";
import Gallery from "@/components/trip/Gallery";
import trip from "@/components/trip/trip.module.css";
import type { CommunityEvent, EventDetails } from "@/content/events";
import { getSite } from "@/lib/site/repository";
import { getPublicEvents } from "@/lib/events/repository";
import { eventStatus, eventWord, lastGathering } from "@/lib/events/status";
import { eventItem } from "@/lib/payments/items";
import { buildEventEnquiryMessage, buildWaLink } from "@/lib/whatsapp";
import NextEveningButton from "./NextEveningButton";
import { EventFactsBox, formatEventDate, formatEventPrice, formatEventTime } from "./EventFactsBox";
import styles from "./events.module.css";

/**
 * The page of an event people can still come to. Same layout as a trip page
 * (and the same styles): title, photos, then the details with the booking card
 * beside them. On phones the card sits right under the photos.
 */
export default async function UpcomingEventDetails({ event, details }: { event: CommunityEvent; details: EventDetails }) {
  const status = eventStatus(event);
  const word = eventWord(event);
  const isOpen = status === "Coming soon";
  const waLink = buildWaLink((await getSite()).whatsappNumber, buildEventEnquiryMessage(event.title));
  const payable = isOpen ? eventItem(event) : null;
  const last = lastGathering(await getPublicEvents());
  const recap = last?.recap;
  const lastWord = last && eventWord(last);
  // The cover first, then real photos of the last evening: highlights, then the rest.
  const photos = [event.cover, ...(recap ? [...recap.highlights, ...recap.gallery] : [])]
    .filter((photo, index, all) => all.findIndex(({ src }) => src === photo.src) === index);
  const waText = payable ? "Enquire on WhatsApp" : "Join on WhatsApp";
  const sections = [
    ["#about", "About"],
    ["#plan", "Plan"],
    ["#included", "Included"],
    ["#good-to-know", "Good to know"],
    ["#refunds", "Refunds"],
    ...(event.faq.length > 0 ? [["#faq", "FAQs"]] : []),
  ];

  return <>
    <div className="container">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Community", href: "/events" }, { label: event.title }]} />
      <div className={trip.titleArea}>
        <div>
          <h1>{event.title}</h1>
          <div className={trip.location}>{event.city}</div>
          <p className={styles.comeAlone}>You can come alone. This is not a dating event.</p>
        </div>
        <div className={trip.titleBadges}>
          {!isOpen && <span className={`${trip.tag} ${trip.tagHighlight}`}>{status}</span>}
          <span className={trip.tag}>{formatEventDate(event)}</span>
          <span className={trip.tag}>About {event.capacity} people</span>
        </div>
      </div>
      <Gallery images={photos} fallbackSrc="/brand/after630-og-square.png" title="Event photo gallery" />
      {last && recap && <p className={styles.photoNote}>With photos from our last {lastWord}, {last.title}.</p>}

      <div className={`${trip.bodyLayout} ${styles.eventBody}`}>
        <aside className={trip.booking} aria-label={`Book this ${word}`}>
          <div className={trip.bookingTop}>
            <span className={trip.bookingTag}>{isOpen ? `Next ${word}` : status}</span>
            <p className={trip.bookingLabel}>{event.priceINR === 0 ? "Entry" : "Price per person"}</p>
            <p className={trip.bookingPrice}>{formatEventPrice(event)}</p>
            {payable && <EventPayNote slug={event.slug} minAge={payable.minAge} maxAge={payable.maxAge} />}
            {payable && <OpenBookings path={payable.path} />}
          </div>
          <div className={trip.bookingFields}>
            <EventFactsBox event={event} inCard />
            {isOpen ? <>
              <div className={styles.cardButtons}>
                {payable && <EventPayButton slug={event.slug} fullWidth />}
                <Button href={waLink ?? "/contact"} external={Boolean(waLink)} variant="whatsapp" fullWidth>
                  <WhatsAppIcon className={styles.whatsappIcon} />
                  {waText}
                </Button>
              </div>
              <p className={trip.bookingHelp}>Asking on WhatsApp is free. It doesn’t reserve a seat.</p>
            </> : <>
              <p className={styles.closedNote}>Message us and we’ll tell you about the next evening.</p>
              <NextEveningButton className={styles.wideButton} />
            </>}
          </div>
          <div className={trip.policyLinks}>
            <Link href="/terms">Terms &amp; Conditions</Link>
            <Link href="/cancellation-refunds">Cancellation &amp; Refunds</Link>
          </div>
        </aside>

        <div className={trip.tripContent}>
          <nav className={trip.subnav} aria-label="Event sections">
            {sections.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>

          <section id="about" className={trip.section}>
            <h2>About the {word}</h2>
            <p>{details.summary}</p>
            <p>{event.intro}</p>
          </section>

          <section id="plan" className={trip.section}>
            <h2>What happens, and when</h2>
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
          </section>

          <section id="included" className={trip.section}>
            <h2>{event.priceINR === 0 ? "What you get" : `What you get for ${formatEventPrice(event)}`}</h2>
            <div className={trip.incGrid}>
              <div className={trip.incBox}>
                <h3>Included</h3>
                <ul>{details.included.map((item) => <li key={item}><b aria-hidden="true">✓</b>{item}</li>)}</ul>
              </div>
              <div className={`${trip.incBox} ${trip.exclusion}`}>
                <h3>Not included</h3>
                <ul>{details.notIncluded.map((item) => <li key={item}><b aria-hidden="true">−</b>{item}</li>)}</ul>
              </div>
            </div>
          </section>

          <section id="good-to-know" className={trip.section}>
            <h2>Good to know</h2>
            <ul className={styles.checkList}>
              {details.goodToKnow.map((item) => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}
            </ul>
            <h3 className={styles.subTitle}>How to get your seat</h3>
            <ol className={styles.numberList}>
              {details.booking.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </section>

          <section id="refunds" className={trip.section}>
            <h2>If you can’t come</h2>
            <p>{details.refund}</p>
          </section>

          {last && recap && <section id="last-evening" className={trip.section}>
            <h2>See our last {lastWord}</h2>
            <p>{recap.text}</p>
            <Button href={`/events/${last.slug}#recap`} variant="outline">{recap.video ? "See all photos & video" : "See all photos"}</Button>
          </section>}

          {event.faq.length > 0 && <section id="faq" className={trip.section}>
            <h2>Questions people ask</h2>
            <Accordion items={event.faq.map(([title, content]) => ({ id: title, title, content }))} />
          </section>}
        </div>
      </div>
    </div>

    {/* Phones: the date, price and buttons stay on screen. WhatsAppFloat hides when this is on the page. */}
    {isOpen && <div className={styles.phoneBar} data-phone-bar>
      <div>
        <span>{formatEventDate(event, "short")}, {formatEventTime(event.startsAt!)}</span>
        <strong>{formatEventPrice(event)}</strong>
      </div>
      <div className={styles.phoneBarButtons}>
        {payable && <EventPayButton slug={event.slug} />}
        <Button href={waLink ?? "/contact"} external={Boolean(waLink)} variant="whatsapp" aria-label={waText}>
          <WhatsAppIcon className={styles.whatsappIcon} />
          {!payable && waText}
        </Button>
      </div>
    </div>}
  </>;
}
