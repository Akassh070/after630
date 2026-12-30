"use client";

import { useState } from "react";
import { editMedia, removeMedia } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import type { Media } from "@/lib/admin/media";
import FocusPoint from "./FocusPoint";
import { PageHead } from "./Look";
import MediaGrid from "./MediaGrid";
import styles from "./admin.module.css";

export default function MediaLibrary({ first }: { first: Media[] }) {
  const [items, setItems] = useState(first);
  const [open, setOpen] = useState<Media | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(media: Media) {
    setBusy(true);
    const ok = await editMedia(media.publicId, media.alt, media.position ?? "").catch(() => false);
    setBusy(false);
    if (!ok) return setMessage("That wasn’t saved. Check your internet and try again.");
    setItems(items.map((item) => (item.publicId === media.publicId ? media : item)));
    setOpen(null);
  }
  async function remove(media: Media) {
    if (!window.confirm("Delete this for good? It can’t be brought back.")) return;
    setBusy(true);
    const result = await removeMedia(media.publicId).catch(() => ({ ok: false, reason: "failed" as const }));
    setBusy(false);
    if (!result.ok) return setMessage(result.reason === "in_use" ? "The website uses this, now or in an earlier version, so it can’t be deleted." : "That didn’t work. Try again.");
    setItems(items.filter((item) => item.publicId !== media.publicId));
    setOpen(null);
  }

  return <>
    <PageHead title="Photos & videos" text="Everything you can use on the website. Upload new ones here, or tap one to describe it." />
    <div className={styles.library}><MediaGrid items={items} onAdd={(media) => setItems((all) => [media, ...all])} onPick={(media) => { setMessage(""); setOpen(media); }} /></div>
    <Dialog open={open !== null} onClose={() => setOpen(null)} title="Photo or video" className={styles.dialog}>
      {open && <div className={styles.stack}>
        {open.uploaded ? <>
          <label className={styles.field}>What does it show?
            <textarea rows={2} maxLength={300} value={open.alt} onChange={(event) => setOpen({ ...open, alt: event.target.value })} />
          </label>
          <p className={styles.hint}>For people who can’t see it, and for Google. Events you’ve already used it in keep their own description.</p>
          {open.kind === "image" && <FocusPoint src={`cloudinary:${open.publicId}`} position={open.position} onChange={(position) => setOpen({ ...open, position })} />}
          {message && <p className={styles.error} role="alert">{message}</p>}
          <div className={styles.row}>
            <Button onClick={() => save(open)} disabled={busy}>Save</Button>
            <Button variant="ghost" onClick={() => remove(open)} disabled={busy}>Delete</Button>
          </div>
        </> : <>
          <p>{open.alt}</p>
          <p className={styles.hint}>This came with the website, so it can’t be changed or deleted here. You can use it in any event.</p>
        </>}
      </div>}
    </Dialog>
  </>;
}
