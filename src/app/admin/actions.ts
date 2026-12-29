"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminDb, requireOwner, requireStaff, SESSION_COOKIE } from "@/lib/admin/auth";
import { addMedia, deleteMedia, listMedia, updateMedia, uploadTicket, type MediaKind } from "@/lib/admin/media";
import { MIN_PASSWORD } from "@/lib/admin/password";
import { refreshSite } from "@/lib/admin/refresh";
import { addHelper, changePassword, cleanName, logIn, logOut, logOutOthers, removeHelper, writeLog } from "@/lib/admin/users";
import {
  archiveEvent, cancelEvent, copyEvent, createEvent, deleteEvent, getEventDoc, mediaInUse, publishEvent, restoreVersion, saveDraft, unpublishEvent,
} from "@/lib/events/store";
import { closeOpenOrders } from "@/lib/payments/bookings";
import { eventKey } from "@/lib/payments/items";
import { isRateLimited } from "@/lib/payments/rate-limit";
import { paymentsService } from "@/lib/payments/service";

/**
 * Everything the admin panel can do. Each of these can be called by anyone who
 * knows its address, so each one checks the login itself and distrusts its input.
 */
export type FormState = { error?: string; done?: string } | undefined;
const str = (value: unknown, max = 200) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value: unknown) => (typeof value === "number" ? value : -1);

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const requestHeaders = await headers();
  if (isRateLimited({ headers: requestHeaders }, "admin-login", 10, 15 * 60_000)) return { error: "Too many tries. Wait 15 minutes and try again." };
  const db = await adminDb();
  const name = str(form.get("name"));
  const session = await logIn(db, name, str(form.get("password")), requestHeaders.get("user-agent") ?? "");
  if (!session) return { error: "The name or password is wrong." };
  // Browsers accept a Secure cookie on http://localhost, except Safari.
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(requestHeaders.get("host") ?? "");
  (await cookies()).set(SESSION_COOKIE, session.token, { httpOnly: true, secure: !isLocal, sameSite: "lax", path: "/admin", expires: session.expiresAt });
  redirect("/admin");
}

export async function logout() {
  const { db, session } = await requireStaff();
  await logOut(db, session.id);
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin/login");
}

export async function newPassword(_: FormState, form: FormData): Promise<FormState> {
  const { db, session } = await requireOwner();
  const next = str(form.get("next"));
  if (next.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters.` };
  if (next !== form.get("again")) return { error: "The two new passwords are different." };
  if (isRateLimited({ headers: await headers() }, "admin-password", 10, 15 * 60_000)) return { error: "Too many tries. Wait 15 minutes and try again." };
  if (!(await changePassword(db, session, str(form.get("current")), next))) return { error: "Your current password is wrong." };
  await writeLog(db, session.user, "Changed the password");
  return { done: "Password changed. Other devices are logged out." };
}

export async function logoutOthers() {
  const { db, session } = await requireOwner();
  await logOutOthers(db, session);
  await writeLog(db, session.user, "Logged out all other devices");
  redirect("/admin/settings");
}

export async function newHelper(_: FormState, form: FormData): Promise<FormState> {
  const { db, session } = await requireOwner();
  const name = cleanName(str(form.get("name")));
  const password = str(form.get("password"));
  if (!/^[a-z0-9._-]{2,60}$/.test(name)) return { error: "Use 2 or more small letters or numbers for the name, without spaces." };
  if (password.length < MIN_PASSWORD) return { error: `Use at least ${MIN_PASSWORD} characters for the password.` };
  if (!(await addHelper(db, name, password))) return { error: "That name is taken." };
  await writeLog(db, session.user, `Added the helper "${name}"`);
  refresh();
  return { done: `Done. "${name}" can log in at /admin with this password.` };
}

export async function deleteHelper(name: string) {
  const { db, session } = await requireOwner();
  if (await removeHelper(db, str(name))) await writeLog(db, session.user, `Removed the helper "${str(name)}"`);
  refresh();
}

export async function newEvent(_: FormState, form: FormData): Promise<FormState> {
  const { db, session } = await requireOwner();
  const title = str(form.get("title"), 120).trim();
  if (!title) return { error: "Give the event a name first." };
  const id = await createEvent(db, title);
  await writeLog(db, session.user, `Created "${title}"`);
  redirect(`/admin/events/${id}`);
}

export async function duplicateEvent(id: string) {
  const { db, session } = await requireOwner();
  const copy = await copyEvent(db, str(id));
  if (!copy) redirect("/admin/events");
  await writeLog(db, session.user, `Copied an event to "${(await getEventDoc(db, copy))?.draft.title}"`);
  redirect(`/admin/events/${copy}`);
}

export async function saveEvent(id: string, rev: number, form: unknown) {
  const { db } = await requireOwner();
  return saveDraft(db, str(id), num(rev), form);
}

export async function publish(id: string, rev: number) {
  const { db, session } = await requireOwner();
  const result = await publishEvent(db, str(id), num(rev), session.user);
  if (result.ok) await changed(id, "Published");
  return result;
}

export type EventStep = "unpublish" | "cancel" | "archive" | "unarchive" | "delete";
export async function changeEvent(id: string, rev: number, step: EventStep) {
  const { db } = await requireOwner();
  const doc = await getEventDoc(db, str(id));
  const args = [db, str(id), num(rev)] as const;
  const result = step === "unpublish" ? await unpublishEvent(...args)
    : step === "cancel" ? await cancelEvent(...args)
    : step === "delete" ? await deleteEvent(db, str(id))
    : await archiveEvent(...args, step === "archive");
  if (!result.ok) return result;
  if (step === "cancel" && doc?.live) {
    // Stop people who are paying right now. A payment that still gets through is refunded by itself.
    const service = await paymentsService().catch(() => null);
    if (service) await closeOpenOrders(service, eventKey(doc.live.slug));
  }
  const DONE: Record<EventStep, string> = { unpublish: "Took off the website", cancel: "Cancelled", archive: "Archived", unarchive: "Brought back", delete: "Deleted" };
  await changed(id, DONE[step], doc?.draft.title);
  return result;
}

export async function restore(id: string, rev: number, versionId: string) {
  const { db } = await requireOwner();
  const result = await restoreVersion(db, str(id), num(rev), str(versionId));
  if (result.ok) await changed(id, "Put back an earlier version of");
  return result;
}

async function changed(id: string, what: string, title?: string) {
  const { db, session } = await requireOwner();
  await writeLog(db, session.user, `${what} "${title ?? (await getEventDoc(db, id))?.draft.title}"`);
  refreshSite();
}

export async function getMedia() {
  const { db } = await requireOwner();
  return listMedia(db);
}

export async function startUpload(kind: MediaKind) {
  await requireOwner();
  return uploadTicket(kind === "video" ? "video" : "image");
}

export async function finishUpload(kind: MediaKind, answer: { publicId: string; version: string; signature: string }, alt: string) {
  const { db } = await requireOwner();
  return addMedia(db, kind === "video" ? "video" : "image", { publicId: str(answer?.publicId), version: str(answer?.version), signature: str(answer?.signature) }, str(alt, 300));
}

export async function editMedia(publicId: string, alt: string, position: string) {
  const { db } = await requireOwner();
  return updateMedia(db, str(publicId), str(alt, 300), str(position, 20));
}

export async function removeMedia(publicId: string): Promise<{ ok: boolean; reason?: "in_use" | "failed" }> {
  const { db, session } = await requireOwner();
  if ((await mediaInUse(db)).has(str(publicId))) return { ok: false, reason: "in_use" };
  if (!(await deleteMedia(db, str(publicId)).catch(() => false))) return { ok: false, reason: "failed" };
  await writeLog(db, session.user, "Deleted a photo or video");
  return { ok: true };
}
