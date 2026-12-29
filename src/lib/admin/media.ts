import { createHash, timingSafeEqual } from "node:crypto";
import type { Db } from "mongodb";
import { imageManifest, videoManifest } from "@/content/images";
import { siteCopy } from "@/content/site";

/**
 * Photos and videos for the admin panel. The browser sends a file straight to
 * Cloudinary with a signature from here, so big files never pass our server.
 */
export type MediaKind = "image" | "video";
export type Media = { publicId: string; kind: MediaKind; alt: string; position?: string; uploaded: boolean };
type MediaDoc = { _id: string; kind: MediaKind; alt: string; position?: string; createdAt: Date };

const FOLDER = "after630/uploads";
const media = (db: Db) => db.collection<MediaDoc>("media");

/** Null when the keys aren't set, or belong to another account than the one the site shows photos from. */
function account() {
  const env = (name: string) => process.env[name]?.trim() || "";
  const cloud = env("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME") || siteCopy.cloudinaryCloudName;
  const key = env("CLOUDINARY_API_KEY");
  const secret = env("CLOUDINARY_API_SECRET");
  if (!key || !secret || (env("CLOUDINARY_CLOUD_NAME") && env("CLOUDINARY_CLOUD_NAME") !== cloud)) return null;
  return { cloud, key, secret };
}

/** Cloudinary's rule: SHA-1 of the sorted parameters followed by the secret. */
export function sign(params: Record<string, string>, secret: string): string {
  const text = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}

/** Where and with which fields the browser uploads one file. */
export function uploadTicket(kind: MediaKind): { url: string; fields: Record<string, string> } | null {
  const cloudinary = account();
  if (!cloudinary) return null;
  const params = { folder: FOLDER, timestamp: String(Math.floor(Date.now() / 1000)) };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudinary.cloud}/${kind}/upload`,
    fields: { ...params, api_key: cloudinary.key, signature: sign(params, cloudinary.secret) },
  };
}

/** Saves an uploaded file, once Cloudinary's own signature proves it is really there. */
export async function addMedia(db: Db, kind: MediaKind, answer: { publicId: string; version: string; signature: string }, alt: string): Promise<Media | null> {
  const cloudinary = account();
  if (!cloudinary || !answer.publicId.startsWith(`${FOLDER}/`)) return null;
  const expected = Buffer.from(sign({ public_id: answer.publicId, version: answer.version }, cloudinary.secret));
  const received = Buffer.from(answer.signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  await media(db).updateOne({ _id: answer.publicId }, { $set: { kind, alt }, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  return { publicId: answer.publicId, kind, alt, uploaded: true };
}

export async function updateMedia(db: Db, publicId: string, alt: string, position: string): Promise<boolean> {
  const { matchedCount } = await media(db).updateOne({ _id: publicId }, {
    $set: { alt: alt.trim().slice(0, 300), ...(/^\d{1,3}% \d{1,3}%$/.test(position) ? { position } : {}) },
  });
  return matchedCount === 1;
}

/** Uploads first (newest on top), then the photos that came with the website. */
export async function listMedia(db: Db): Promise<Media[]> {
  const uploads = await media(db).find({}).sort({ createdAt: -1 }).toArray();
  const fromCode = (kind: MediaKind, manifest: Record<string, { publicId: string; alt: string; position?: string }>) =>
    Object.values(manifest).map(({ publicId, alt, position }): Media => ({ publicId, kind, alt, ...(position ? { position } : {}), uploaded: false }));
  return [
    ...uploads.map(({ _id, kind, alt, position }): Media => ({ publicId: _id, kind, alt, ...(position ? { position } : {}), uploaded: true })),
    ...fromCode("image", imageManifest), ...fromCode("video", videoManifest),
  ];
}

/** Deletes an upload for good, here and at Cloudinary. The caller checks that nothing uses it. */
export async function deleteMedia(db: Db, publicId: string): Promise<boolean> {
  const cloudinary = account();
  const doc = await media(db).findOne({ _id: publicId });
  if (!cloudinary || !doc) return false;
  const params = { invalidate: "true", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/${doc.kind}/destroy`, {
    method: "POST",
    body: new URLSearchParams({ ...params, api_key: cloudinary.key, signature: sign(params, cloudinary.secret) }),
    signal: AbortSignal.timeout(15_000),
  });
  const { result } = (await response.json().catch(() => ({}))) as { result?: string };
  if (!response.ok || (result !== "ok" && result !== "not found")) return false;
  await media(db).deleteOne({ _id: publicId });
  return true;
}
