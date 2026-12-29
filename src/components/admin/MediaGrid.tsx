"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import type { Media, MediaKind } from "@/lib/admin/media";
import { videoSource } from "@/lib/video-source";
import { uploadFile } from "./upload";
import styles from "./admin.module.css";

const PAGE = 36;

export function MediaThumb({ media }: { media: Pick<Media, "publicId" | "kind" | "alt" | "position"> }) {
  // eslint-disable-next-line @next/next/no-img-element -- a video's poster is a ready Cloudinary URL
  if (media.kind === "video") return <img src={videoSource(media.publicId, "", { width: 360 }).poster} alt={media.alt || "Video"} loading="lazy" />;
  return <Image src={`cloudinary:${media.publicId}`} alt={media.alt || "Photo without a description"} width={240} height={240} sizes="160px" style={{ objectPosition: media.position }} />;
}

/** Upload button and all photos (or videos). Tapping one calls onPick. */
export default function MediaGrid({ items, kind, picked = [], onAdd, onPick }: {
  items: Media[];
  kind?: MediaKind;
  picked?: string[];
  onAdd: (media: Media) => void;
  onPick: (media: Media) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const words = search.toLowerCase().trim();
  const found = items.filter((media) => (!kind || media.kind === kind) && (!words || media.alt.toLowerCase().includes(words)));

  async function upload(files: File[]) {
    setErrors([]);
    for (const [index, file] of files.entries()) {
      const step = files.length > 1 ? `${index + 1} of ${files.length}: ` : "";
      setProgress(`Uploading ${step}0%`);
      try {
        onAdd(await uploadFile(file, (percent) => setProgress(`Uploading ${step}${percent}%`)));
      } catch (error) {
        setErrors((all) => [...all, error instanceof Error ? error.message : "That didn’t upload. Try again."]);
      }
    }
    setProgress(null);
  }

  return (
    <div className={styles.stack}>
      <div className={styles.inline}>
        <label className={styles.field}>Search<input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setShown(PAGE); }} placeholder="Words in the description" /></label>
        <Button onClick={() => input.current?.click()} disabled={progress !== null}>{progress ?? (kind === "video" ? "Upload a video" : kind === "image" ? "Upload photos" : "Upload")}</Button>
        <input
          ref={input} type="file" hidden multiple={kind !== "video"} data-upload
          accept={kind === "video" ? "video/*" : kind === "image" ? "image/*" : "image/*,video/*"}
          onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; upload(files); }}
        />
      </div>
      {errors.map((error) => <p key={error} className={styles.error} role="alert">{error}</p>)}
      {found.length === 0 && <p className={styles.hint}>Nothing found.</p>}
      <ul className={styles.media}>
        {found.slice(0, shown).map((media) => (
          <li key={media.publicId}>
            <button type="button" aria-pressed={picked.includes(media.publicId)} onClick={() => onPick(media)}>
              <MediaThumb media={media} />
              {!media.alt && <span>No description</span>}
              {media.kind === "video" && media.alt && <span>Video</span>}
            </button>
          </li>
        ))}
      </ul>
      {found.length > shown && <Button variant="ghost" onClick={() => setShown(shown + PAGE)}>Show more</Button>}
    </div>
  );
}
