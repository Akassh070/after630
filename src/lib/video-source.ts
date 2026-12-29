import { siteCopy } from "@/content/site";
import { localPreviewBase } from "@/lib/media-preview";

export type VideoSource = {
  /** H.264 MP4, width-limited; silent unless made with `audio: true`. */
  src: string;
  /** A frame as an image (the first unless `posterAt`), shown before playback (and if autoplay is blocked). */
  poster: string;
  alt: string;
};

/** Delivery URLs for a clip on Cloudinary. See `video()` in images.ts for the options. */
export function videoSource(
  publicId: string,
  alt: string,
  { width = 720, audio = false, posterAt = 0 }: { width?: number; audio?: boolean; posterAt?: number } = {},
): VideoSource {
  const preview = localPreviewBase(publicId);
  if (preview) return { src: `${preview}.mp4`, poster: `${preview}-poster.jpg`, alt };
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || siteCopy.cloudinaryCloudName;
  const base = `https://res.cloudinary.com/${cloud}/video/upload`;
  return {
    src: `${base}/q_auto,c_limit,w_${width},vc_h264${audio ? "" : ",ac_none"}/${publicId}.mp4`,
    poster: `${base}/so_${posterAt},q_auto,c_limit,w_${width}/${publicId}.jpg`,
    alt,
  };
}
