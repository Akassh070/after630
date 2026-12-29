"use client";

import { useId, useState, type ReactNode } from "react";
import { getMedia } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import type { Media, MediaKind } from "@/lib/admin/media";
import type { Photo } from "@/lib/content/form";
import FocusPoint from "./FocusPoint";
import MediaGrid, { MediaThumb } from "./MediaGrid";
import styles from "./admin.module.css";

export function TextField({ label, value, onChange, hint, rows, max = 3000, goodLength, ...rest }: {
  label: string; value: string; onChange: (value: string) => void; hint?: string; rows?: number; max?: number;
  /** Shows a counter, and says so when it gets longer than this. */
  goodLength?: number; placeholder?: string; type?: string; disabled?: boolean; inputMode?: "url";
}) {
  const hintId = useId();
  const props = { value, maxLength: max, "aria-describedby": hint || goodLength ? hintId : undefined, ...rest };
  return (
    <div className={styles.field}>
      <label>
        {label}
        {rows ? <textarea rows={rows} {...props} onChange={(event) => onChange(event.target.value)} /> : <input {...props} onChange={(event) => onChange(event.target.value)} />}
      </label>
      {(hint || goodLength) && <small id={hintId}>{hint}{goodLength && ` ${value.length} of ${goodLength} letters${value.length > goodLength ? ": Google will cut the end off." : "."}`}</small>}
    </div>
  );
}

export function NumberField({ label, value, onChange, hint, prefix }: { label: string; value: number | undefined; onChange: (value: number | undefined) => void; hint?: string; prefix?: string }) {
  const hintId = useId();
  return (
    <div className={styles.field}>
      <label>
        {label}
        <span className={styles.number}>{prefix && <i aria-hidden="true">{prefix}</i>}
          <input inputMode="numeric" value={value ?? ""} aria-describedby={hint ? hintId : undefined} onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 7);
            onChange(digits ? Number(digits) : undefined);
          }} />
        </span>
      </label>
      {hint && <small id={hintId}>{hint}</small>}
    </div>
  );
}

const move = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** A list you can add to, shorten and reorder. */
export function Rows<T>({ title, hint, name, within = "", items, blank, locked, onChange, children }: {
  title: string; hint?: string;
  /** What one row is, for the buttons: "question" gives "Add question". */
  name: string;
  /** The row this list is inside of, so its buttons can be told apart. */
  within?: string;
  items: T[]; blank: () => T; onChange: (items: T[]) => void;
  /** Rows that can't be removed. */
  locked?: (item: T) => boolean;
  children: (item: T, set: (item: T) => void, label: string) => ReactNode;
}) {
  return (
    <fieldset className={styles.rows}>
      <legend>{title}</legend>
      {hint && <p className={styles.hint}>{hint}</p>}
      <ol>
        {items.map((item, index) => {
          const label = `${within && `${within}, `}${name} ${index + 1}`;
          return (
            <li key={index}>
              <div className={styles.rowFields}>{children(item, (next) => onChange(items.map((old, i) => (i === index ? next : old))), label)}</div>
              <div className={styles.rowButtons}>
                <button type="button" aria-label={`Move ${label} up`} title="Move up" disabled={index === 0} onClick={() => onChange(move(items, index, index - 1))}>↑</button>
                <button type="button" aria-label={`Move ${label} down`} title="Move down" disabled={index === items.length - 1} onClick={() => onChange(move(items, index, index + 1))}>↓</button>
                <button type="button" aria-label={`Remove ${label}`} title="Remove" disabled={locked?.(item)} onClick={() => onChange(items.filter((_, i) => i !== index))}>×</button>
              </div>
            </li>
          );
        })}
      </ol>
      <Button variant="ghost" onClick={() => onChange([...items, blank()])}>Add {name}</Button>
    </fieldset>
  );
}

export function Lines({ title, name, hint, items, onChange }: { title: string; name: string; hint?: string; items: string[]; onChange: (items: string[]) => void }) {
  return (
    <Rows title={title} name={name} hint={hint} items={items} blank={() => ""} onChange={onChange}>
      {(item, set, label) => <input aria-label={`${title}: ${label}`} value={item} maxLength={500} onChange={(event) => set(event.target.value)} />}
    </Rows>
  );
}

export function Pairs({ title, name, hint, first, second, items, onChange }: {
  title: string; name: string; hint?: string; first: string; second: string; items: [string, string][]; onChange: (items: [string, string][]) => void;
}) {
  return (
    <Rows<[string, string]> title={title} name={name} hint={hint} items={items} blank={() => ["", ""]} onChange={onChange}>
      {([a, b], set, label) => <>
        <input aria-label={`${label}: ${first}`} placeholder={first} value={a} maxLength={300} onChange={(event) => set([event.target.value, b])} />
        <textarea aria-label={`${label}: ${second}`} placeholder={second} rows={2} value={b} maxLength={3000} onChange={(event) => set([a, event.target.value])} />
      </>}
    </Rows>
  );
}

const publicId = (src: string) => src.replace(/^cloudinary:/, "");

/** A button that opens the library. With `picked`, it stays open so several can be chosen. */
export function PickMedia({ label, kind, picked, onPick }: { label: string; kind: MediaKind; picked?: string[]; onPick: (media: Media) => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Media[] | null>(null);
  const [failed, setFailed] = useState(false);
  function show() {
    setOpen(true);
    setFailed(false);
    getMedia().then(setItems, () => setFailed(true));
  }
  return <>
    <Button variant="ghost" onClick={show}>{label}</Button>
    <Dialog open={open} onClose={() => setOpen(false)} title={label} className={styles.dialog}>
      {open && (failed ? <p className={styles.error} role="alert">The photos didn’t load. Close this and try again.</p>
        : !items ? <p>Loading…</p>
        : <MediaGrid
            items={items} kind={kind} picked={picked}
            onAdd={(media) => setItems((all) => [media, ...(all ?? [])])}
            onPick={(media) => { onPick(media); if (!picked) setOpen(false); }}
          />)}
      {picked && <div className={styles.dialogEnd}><Button onClick={() => setOpen(false)}>Done, {picked.length} chosen</Button></div>}
    </Dialog>
  </>;
}

const toPhoto = ({ publicId, alt, position }: Media): Photo => ({ src: `cloudinary:${publicId}`, alt, ...(position ? { position } : {}) });

function PhotoDetails({ photo, onChange }: { photo: Photo; onChange: (photo: Photo) => void }) {
  return <>
    <TextField label="What does it show?" max={300} value={photo.alt} onChange={(alt) => onChange({ ...photo, alt })} />
    <FocusPoint src={photo.src} position={photo.position} onChange={(position) => onChange({ ...photo, position })} />
  </>;
}

export function PhotoField({ label, photo, onChange }: { label: string; photo: Photo; onChange: (photo: Photo) => void }) {
  return (
    <fieldset className={styles.rows}>
      <legend>{label}</legend>
      {photo.src && <div className={styles.photo}>
        <MediaThumb media={{ ...photo, publicId: publicId(photo.src), kind: "image" }} />
        <div className={styles.rowFields}><PhotoDetails photo={photo} onChange={onChange} /></div>
      </div>}
      <PickMedia label={photo.src ? "Choose another photo" : "Choose a photo"} kind="image" onPick={(media) => onChange(toPhoto(media))} />
    </fieldset>
  );
}

export function PhotoList({ title, hint, photos, onChange }: { title: string; hint: string; photos: Photo[]; onChange: (photos: Photo[]) => void }) {
  return (
    <fieldset className={styles.rows}>
      <legend>{title}</legend>
      <p className={styles.hint}>{hint} {photos.length} chosen.</p>
      <ol>
        {photos.map((photo, index) => (
          <li key={photo.src}>
            <div className={styles.photo}>
              <MediaThumb media={{ ...photo, publicId: publicId(photo.src), kind: "image" }} />
              <div className={styles.rowFields}>
                <TextField label={`Photo ${index + 1}: what does it show?`} max={300} value={photo.alt} onChange={(alt) => onChange(photos.map((old) => (old === photo ? { ...photo, alt } : old)))} />
              </div>
            </div>
            <div className={styles.rowButtons}>
              <button type="button" aria-label={`Move photo ${index + 1} up`} disabled={index === 0} onClick={() => onChange(move(photos, index, index - 1))}>↑</button>
              <button type="button" aria-label={`Move photo ${index + 1} down`} disabled={index === photos.length - 1} onClick={() => onChange(move(photos, index, index + 1))}>↓</button>
              <button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => onChange(photos.filter((old) => old !== photo))}>×</button>
            </div>
          </li>
        ))}
      </ol>
      <PickMedia label="Choose photos" kind="image" picked={photos.map(({ src }) => publicId(src))} onPick={(media) => {
        const src = `cloudinary:${media.publicId}`;
        onChange(photos.some((photo) => photo.src === src) ? photos.filter((photo) => photo.src !== src) : [...photos, toPhoto(media)]);
      }} />
    </fieldset>
  );
}
