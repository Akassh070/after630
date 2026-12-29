import { finishUpload, startUpload } from "@/app/admin/actions";
import type { Media, MediaKind } from "@/lib/admin/media";

/** Cloudinary's free plan refuses anything bigger. */
const LIMIT_MB: Record<MediaKind, number> = { image: 10, video: 100 };
const MAX_SIDE = 2400;

/** Phone photos are huge: shrink them here, so uploading is quick on mobile data. Also turns them the right way up. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff"; // see-through PNGs would turn black
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const small = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
    return small && small.size < file.size ? small : file;
  } catch {
    return file; // a format this browser can't read, such as HEIC: Cloudinary may still take it
  }
}

/** Sends one file to Cloudinary and adds it to the library. Throws an error whose message can be shown. */
export async function uploadFile(file: File, onProgress: (percent: number) => void): Promise<Media> {
  const kind: MediaKind = file.type.startsWith("video/") ? "video" : "image";
  const blob = kind === "image" ? await shrink(file) : file;
  if (blob.size > LIMIT_MB[kind] * 1024 * 1024) throw new Error(`${file.name} is too big. The limit is ${LIMIT_MB[kind]} MB.`);
  const ticket = await startUpload(kind);
  if (!ticket) throw new Error("Uploading isn’t set up. The Cloudinary keys are missing on this server.");
  const body = new FormData();
  for (const [name, value] of Object.entries(ticket.fields)) body.set(name, value);
  body.set("file", blob, file.name);
  const answer = await new Promise<{ public_id: string; version: number; signature: string }>((resolve, reject) => {
    const request = new XMLHttpRequest(); // fetch can't report progress
    request.open("POST", ticket.url);
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) => onProgress(Math.round((loaded / total) * 100));
    request.onload = () => (request.status === 200 ? resolve(request.response) : reject(new Error(`${file.name} wasn’t accepted. ${request.response?.error?.message ?? ""}`)));
    request.onerror = () => reject(new Error(`${file.name} didn’t upload. Check your internet and try again.`));
    request.send(body);
  });
  const media = await finishUpload(kind, { publicId: answer.public_id, version: String(answer.version), signature: answer.signature }, "");
  if (!media) throw new Error(`${file.name} was uploaded but couldn’t be saved. Try again.`);
  return media;
}
