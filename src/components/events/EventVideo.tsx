import type { VideoSource } from "@/lib/images";
import styles from "./events.module.css";

/**
 * A vertical (9:16) highlight video with its soundtrack. It never autoplays:
 * the visitor presses play on the native controls. preload="none" keeps the
 * page light until then, and the poster frame holds the space.
 */
export default function EventVideo({ clip, className }: { clip: VideoSource; className?: string }) {
  return (
    <figure className={`${styles.videoFrame} ${className ?? ""}`}>
      <video
        controls
        playsInline
        preload="none"
        poster={clip.poster}
        width={720}
        height={1280}
        aria-label={clip.alt}
      >
        <source src={clip.src} type="video/mp4" />
        <a href={clip.src}>Download the highlight video (MP4)</a>
      </video>
    </figure>
  );
}
