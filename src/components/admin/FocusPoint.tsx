"use client";

import Image from "next/image";
import styles from "./admin.module.css";

/** Which part of a photo stays in view when it's cropped. */
export default function FocusPoint({ src, position = "50% 50%", onChange }: { src: string; position?: string; onChange: (position: string) => void }) {
  const [x, y] = position.split(" ").map((part) => parseInt(part, 10));
  return (
    <details className={styles.focus}>
      <summary>Move the photo inside its frame</summary>
      <div className={styles.crops}>
        <Image src={src} alt="How a wide crop looks" width={320} height={180} style={{ objectPosition: position }} />
        <Image src={src} alt="How a tall crop looks" width={135} height={240} style={{ objectPosition: position }} />
      </div>
      <label className={styles.field}>Left to right<input type="range" min={0} max={100} step={5} value={x} onChange={(event) => onChange(`${event.target.value}% ${y}%`)} /></label>
      <label className={styles.field}>Top to bottom<input type="range" min={0} max={100} step={5} value={y} onChange={(event) => onChange(`${x}% ${event.target.value}%`)} /></label>
    </details>
  );
}
