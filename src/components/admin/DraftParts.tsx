"use client";

import { useState, type ReactNode } from "react";
import { duplicate } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import type { ListedKind } from "@/lib/admin/stores";
import type { Issue } from "@/lib/content/form";
import type { Draft, DraftProps } from "./useDraft";
import { PageHead } from "./Look";
import styles from "./admin.module.css";

/** The parts every admin form has around its fields. */

type Base = { title: string; slug: string };
type Common = { word: string; path: string; props: DraftProps<Base> };

export function EditorTop<T extends Base>({ draft, status, word, path, props: { liveSlug, archived, bookings } }: Common & { draft: Draft<T>; status: string }) {
  return (
    <div className={styles.top}>
      <PageHead title={draft.value.title || `Untitled ${word}`} back={[`/admin${path}`, `All ${word}s`]} />
      <p className={styles.tags}>
        <b className={liveSlug ? styles.good : styles.plain}>{archived ? "Put away" : liveSlug ? status : "Not on the website yet"}</b>
        {liveSlug && draft.changed && <b className={styles.warn}>Changes not on the website yet</b>}
        {bookings.seats > 0 && <b className={styles.plain}>{bookings.seats} {bookings.seats === 1 ? "seat" : "seats"} taken</b>}
        {liveSlug && <a href={`${path}/${liveSlug}`} target="_blank" rel="noopener">Open the page ↗</a>}
      </p>
    </div>
  );
}

export const Issues = ({ issues }: { issues: Issue[] }) => issues.length > 0 && (
  <div className={styles.issues} role="alert">
    <h2>Finish this first</h2>
    <p>Tap a line to go there.</p>
    <ul>{issues.map((issue) => <li key={issue.at + issue.text}><a href={`#${issue.at}`}>{issue.text}</a></li>)}</ul>
  </div>
);

/** Copy, cancel, take off the website, archive, delete, and earlier versions. */
export function MoreActions<T extends Base>({ kind, draft, word, canCancel, props }: Common & { kind: ListedKind; draft: Draft<T>; canCancel: boolean }) {
  const [copied, setCopied] = useState(false);
  const { id, liveSlug, archived, wasPublished, previewKey, bookings } = props;
  const { busy, save, step } = draft;
  return (
    <details className={styles.fold}>
      <summary>{liveSlug ? canCancel ? `Copy, cancel or take off the website` : "Copy or take off the website" : "Copy, share or put away"}</summary>
      <div className={styles.row}>
        <Button variant="ghost" disabled={busy} onClick={async () => { if (await save()) await duplicate(kind, id); }}>Make a new {word} from this one</Button>
        <Button variant="ghost" onClick={async () => {
          await navigator.clipboard.writeText(`${window.location.origin}/preview/${previewKey}`);
          setCopied(true);
        }}>{copied ? "Link copied" : "Copy a link to show someone"}</Button>
        {liveSlug && canCancel && <Button variant="ghost" disabled={busy} onClick={() => step("cancel", `Cancel this ${word}? The page will say so and nobody can book any more.${bookings.paid > 0 ? `\n\nThen open Bookings to refund and tell the ${bookings.paid === 1 ? "person who has" : `people in ${bookings.paid} bookings who have`} a seat.` : ""}`)}>Cancel the {word}</Button>}
        {liveSlug && <Button variant="ghost" disabled={busy} onClick={() => step("unpublish", "Take this off the website? Everything you wrote stays here.")}>Take off the website</Button>}
        {!liveSlug && !archived && <Button variant="ghost" disabled={busy} onClick={() => step("archive", "Put this away? It moves to the bottom of the list, and you can bring it back any time.")}>Put away</Button>}
        {archived && <Button variant="ghost" disabled={busy} onClick={() => step("unarchive", "Bring this back to your list?")}>Bring back</Button>}
        {!wasPublished && <Button variant="ghost" disabled={busy} onClick={() => step("delete", `Delete this ${word} for good?`)}>Delete it</Button>}
      </div>
      <p className={styles.hint}>Anyone who has that link can see how it looks, also before it’s on the website.</p>
      <Versions draft={draft} versions={props.versions} />
    </details>
  );
}

export function Versions<T extends object>({ draft, versions }: { draft: Draft<T>; versions: DraftProps<T>["versions"] }) {
  return versions.length > 0 && <details>
    <summary>Go back to an earlier version</summary>
    <ul className={styles.lines}>
      {versions.map((version) => <li key={version.id}>
        <span>{version.at}, {version.by}</span>
        <Button variant="ghost" disabled={draft.busy} onClick={() => draft.restore(version.id)}>Use this version</Button>
      </li>)}
    </ul>
  </details>;
}

export function SaveBar<T extends object>({ draft, isLive, question, children }: { draft: Draft<T>; isLive: boolean; question: string; children?: ReactNode }) {
  const { problem, saved, busy, changed, todo } = draft;
  const state = todo.length > 0 ? `${todo.length} ${todo.length === 1 ? "thing" : "things"} left to do`
    : !isLive ? "Ready for the website" : changed ? "The website still shows the old version" : "The website is up to date";
  return (
    <div className={styles.bar}>
      <p role="status" className={problem ? styles.error : styles.hint}>{problem || <><span>{saved ? "Saved" : "Saving…"}</span><strong>{state}</strong></>}</p>
      <div>
        {children}
        <Button variant="ghost" onClick={draft.openPreview} disabled={busy}>See how it looks</Button>
        <Button onClick={() => draft.publishNow(question)} disabled={busy || (isLive && !changed)}>{busy ? "Working…" : !isLive ? "Put on website" : changed ? "Update website" : "On the website"}</Button>
      </div>
    </div>
  );
}

export function publishQuestion(word: string, { liveSlug, bookings }: DraftProps<unknown>): string {
  if (liveSlug === null) return `Put this ${word} on the website?`;
  return bookings.paid > 0
    ? `${bookings.paid} ${bookings.paid === 1 ? "booking is" : "bookings are"} already paid. If you changed the date, time or place, Bookings shows you whom to tell.\n\nUpdate the website?`
    : "Update the website with these changes?";
}
