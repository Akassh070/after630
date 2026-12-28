/**
 * Development-only local preview for new media that isn't on Cloudinary yet,
 * so a page can be reviewed before anything is uploaded or deployed.
 *
 * Start `next dev` with both variables set, and serve the converted files
 * from a local static server laid out by Cloudinary publicId:
 *
 *   NEXT_PUBLIC_MEDIA_PREVIEW_URL=http://localhost:4100
 *   NEXT_PUBLIC_MEDIA_PREVIEW_PREFIX=after630/events/strangers-and-stories-2/
 *
 * Only publicIds under the prefix are redirected (photos: `<publicId>.webp`,
 * videos: `<publicId>.mp4` + `<publicId>-poster.jpg`); everything else still
 * loads from Cloudinary. Production builds ignore it entirely.
 */
export function localPreviewBase(publicId: string): string | null {
  if (process.env.NODE_ENV === "production") return null;
  const base = process.env.NEXT_PUBLIC_MEDIA_PREVIEW_URL;
  const prefix = process.env.NEXT_PUBLIC_MEDIA_PREVIEW_PREFIX;
  if (!base || !prefix || !publicId.startsWith(prefix)) return null;
  return `${base.replace(/\/$/, "")}/${publicId}`;
}
