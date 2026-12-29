"use client";

import { useState, type ReactNode } from "react";
import { duplicate } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import type { ContentKind } from "@/lib/admin/stores";
import type { Issue } from "@/lib/content/form";
import type { Draft, DraftProps } from "./useDraft";
import styles from "./admin.module.css";

/** The parts every admin form has around its fields. */

type Base = { title: string; slug: string };
type Common = { word: string; path: string; props: DraftProps<Base> };

export function EditorTop<T extends Base>({ draft, status, word, path, props: { liveSlug, archived, bookings } }: Common & { draft: Draft<T>; status: string }) {
  return (
    <div className={styles.top}>
      <h1>{draft.value.title || `Untitled ${word}`}</h1>
      <p className={styles.tags}>
        <b className={liveSlug ? styles.good : styles.plain}>{archived ? "Archived" : liveSlug ? status : "Not on the website"}</b>
        {liveSlug && draft.changed && <b className={styles.warn}>Unpublished changes</b>}
        {bookings.seats > 0 && <b className={styles.plain}>{bookings.seats} {bookings.seats === 1 ? "seat" : "seats"} taken</b>}
        {liveSlug && <a href={`${path}/${liveSlug}`} target="_blank" rel="noopener">Open the page ↗</a>}
      </p>
    </div>
  );
}

export const Chips = ({ sections }: { sections: [string, string][] }) => (
  <nav className={styles.chips} aria-label="Parts of the form">
    {sections.map(([key, name]) => <a key={key} href={`#${key}`}>{name}</a>)}
  </nav>
);

export const Issues = ({ issues }: { issues: Issue[] }) => issues.length > 0 && (
  <div className={styles.issues} role="alert">
    <h2>Fix this first</h2>
    <ul>{issues.map((issue) => <li key={issue.at + issue.text}><a href={`#${issue.at}`}>{issue.text}</a></li>)}</ul>
  </div>
);

/** Copy, cancel, take off the website, archive, delete, and earlier versions. */
export function MoreActions<T extends Base>({ kind, draft, word, canCancel, props }: Common & { kind: ContentKind; draft: Draft<T>; canCancel: boolean }) {
  const [copied, setCopied] = useState(false);
  const { id, liveSlug, archived, wasPublished, previewKey, bookings } = props;
  const { busy, save, step } = draft;
  return (
    <section className={styles.box}>
      <h2>More</h2>
      <div className={styles.row}>
        <Button variant="ghost" disabled={busy} onClick={async () => { if (await save()) await duplicate(kind, id); }}>Copy to a new {word}</Button>
        <Button variant="ghost" onClick={async () => {
          await navigator.clipboard.writeText(`${window.location.origin}/preview/${previewKey}`);
          setCopied(true);
        }}>{copied ? "Preview link copied" : "Copy preview link"}</Button>
        {liveSlug && canCancel && <Button variant="ghost" disabled={busy} onClick={() => step("cancel", `Cancel this ${word}? The page will say so and nobody can book any more.${bookings.paid > 0 ? `\n\nThen open Bookings to refund and tell the ${bookings.paid === 1 ? "person who has" : `people in ${bookings.paid} bookings who have`} a seat.` : ""}`)}>Cancel the {word}</Button>}
        {liveSlug && <Button variant="ghost" disabled={busy} onClick={() => step("unpublish", "Take this off the website? Your draft stays here.")}>Take off the website</Button>}
        {!liveSlug && !archived && <Button variant="ghost" disabled={busy} onClick={() => step("archive", "Archive this? You can bring it back any time.")}>Archive</Button>}
        {archived && <Button variant="ghost" disabled={busy} onClick={() => step("unarchive", "Bring this back to your drafts?")}>Bring back</Button>}
        {!wasPublished && <Button variant="ghost" disabled={busy} onClick={() => step("delete", "Delete this draft for good?")}>Delete draft</Button>}
      </div>
      <p className={styles.hint}>Anyone with the preview link can see this draft.</p>
      <Versions draft={draft} versions={props.versions} />
    </section>
  );
}

export function Versions<T extends object>({ draft, versions }: { draft: Draft<T>; versions: DraftProps<T>["versions"] }) {
  return versions.length > 0 && <details>
    <summary>Earlier versions</summary>
    <ul className={styles.lines}>
      {versions.map((version) => <li key={version.id}>
        <span>{version.at}, {version.by}</span>
        <Button variant="ghost" disabled={draft.busy} onClick={() => draft.restore(version.id)}>Use this version</Button>
      </li>)}
    </ul>
  </details>;
}

export function SaveBar<T extends object>({ draft, isLive, question, children }: { draft: Draft<T>; isLive: boolean; question: string; children?: ReactNode }) {
  const { problem, saved, busy, changed } = draft;
  return (
    <div className={styles.bar}>
      <p role="status" className={problem ? styles.error : styles.hint}>{problem || (saved ? "Saved" : "Saving…")}</p>
      <div>
        {children}
        <Button variant="ghost" onClick={draft.openPreview} disabled={busy}>Preview</Button>
        <Button onClick={() => draft.publishNow(question)} disabled={busy || (isLive && !changed)}>{busy ? "Working…" : !isLive ? "Publish" : changed ? "Publish changes" : "Published"}</Button>
      </div>
    </div>
  );
}

export function publishQuestion(word: string, { liveSlug, bookings }: DraftProps<unknown>): string {
  if (liveSlug === null) return `Put this ${word} on the website?`;
  return bookings.paid > 0
    ? `${bookings.paid} ${bookings.paid === 1 ? "booking is" : "bookings are"} already paid. If you changed the date, time or place, Bookings shows you whom to tell.\n\nPublish these changes?`
    : "Publish these changes?";
}
