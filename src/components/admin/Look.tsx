import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";

/** The pieces every admin page is made of, so they all look and work the same. */

export const countdown = (days: number) => (days < 0 ? "Happening now" : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`);

/** Title, one line saying what the page is for, and the main button. */
export const PageHead = ({ title, text, back, children }: { title: string; text?: ReactNode; back?: [href: string, name: string]; children?: ReactNode }) => (
  <header className={styles.pageHead}>
    <div>
      {back && <Link href={back[0]} className={styles.back}>← {back[1]}</Link>}
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </div>
    {children && <div className={styles.buttons}>{children}</div>}
  </header>
);

export const Avatar = ({ name }: { name: string }) => <i className={styles.avatar} aria-hidden="true">{name.trim()[0]?.toUpperCase() ?? "?"}</i>;

/** How full it is, as a bar and in words. */
export function Meter({ taken, capacity, text, end }: { taken: number; capacity?: number; text?: string; end?: string }) {
  if (!capacity) return <p className={styles.seats}><strong>{text ?? `${taken} ${taken === 1 ? "seat" : "seats"} taken`}</strong></p>;
  const left = Math.max(0, capacity - taken);
  return (
    <div className={styles.seats}>
      <p><strong>{text ?? `${taken} of ${capacity} seats taken`}</strong><span>{end ?? (left > 0 ? `${left} left` : "Full")}</span></p>
      <div className={styles.meter} aria-hidden="true"><i style={{ width: `${Math.min(100, (taken / capacity) * 100)}%` }} /></div>
    </div>
  );
}

type Photo = { src: string; position?: string };
/** An event or trip: photo, name, date, and whatever else the page wants to say. */
export const PhotoCard = ({ href, photo, title, text, children }: { href: string; photo?: Photo; title: string; text: string; children?: ReactNode }) => (
  <Link href={href} className={styles.photoCard}>
    <span className={styles.thumb}>{photo?.src && <Image src={photo.src} alt="" fill sizes="(max-width: 700px) 112px, 340px" style={{ objectPosition: photo.position }} />}</span>
    <span className={styles.cardText}><strong>{title}</strong><span>{text}</span>{children}</span>
  </Link>
);
