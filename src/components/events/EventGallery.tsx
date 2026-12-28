"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Dialog from "@/components/ui/Dialog";
import styles from "./events.module.css";

type Photo = { src: string; alt: string };

// Every gallery photo is a 1200×2133 (9:16) export. Tiles keep that exact
// ratio, so nothing is cropped and the grid reserves its space before load.
const WIDTH = 1200;
const HEIGHT = 2133;
const SWIPE_PX = 40;

export default function EventGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      <ul className={styles.gallery}>
        {photos.map((photo, index) => (
          <li key={photo.src}>
            <button
              type="button"
              className={styles.galleryTile}
              aria-label={`Open photo ${index + 1} of ${photos.length}: ${photo.alt}`}
              onClick={() => setOpenIndex(index)}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={WIDTH}
                height={HEIGHT}
                sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 200px"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={openIndex !== null}
        onClose={() => setOpenIndex(null)}
        title={`${title} photos`}
        className={styles.lightbox}
      >
        {openIndex !== null && <Lightbox photos={photos} index={openIndex} onChangeIndex={setOpenIndex} />}
      </Dialog>
    </>
  );
}

function Lightbox({
  photos,
  index,
  onChangeIndex,
}: {
  photos: Photo[];
  index: number;
  onChangeIndex: (index: number) => void;
}) {
  const photo = photos[index];
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  function goTo(next: number) {
    onChangeIndex((next + photos.length) % photos.length);
  }

  // On the document, not a local element: the native <dialog> focuses its
  // close button on open, which sits outside this subtree.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") goTo(index - 1);
      if (event.key === "ArrowRight") goTo(index + 1);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, photos.length]);

  return (
    <div>
      <div
        className={styles.lightboxImg}
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          // A mostly-horizontal swipe: left shows the next photo, right the previous one.
          if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) goTo(dx < 0 ? index + 1 : index - 1);
        }}
      >
        <Image key={photo.src} src={photo.src} alt={photo.alt} fill sizes="(max-width: 640px) 100vw, 480px" />
      </div>
      <div className={styles.lightboxBar}>
        <button type="button" onClick={() => goTo(index - 1)} aria-label="Previous photo">
          ← Previous
        </button>
        <p aria-live="polite">
          {index + 1} / {photos.length}
          <span className={styles.lightboxCaption}>{photo.alt}</span>
        </p>
        <button type="button" onClick={() => goTo(index + 1)} aria-label="Next photo">
          Next →
        </button>
      </div>
    </div>
  );
}
