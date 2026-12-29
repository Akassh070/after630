"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminDb, requireOwner, requireStaff, SESSION_COOKIE } from "@/lib/admin/auth";
import { addMedia, deleteMedia, listMedia, updateMedia, uploadTicket, type MediaKind } from "@/lib/admin/media";
import { MIN_PASSWORD } from "@/lib/admin/password";
import { refreshSite } from "@/lib/admin/refresh";
import { addHelper, changePassword, cleanName, logIn, logOut, logOutOthers, removeHelper, writeLog } from "@/lib/admin/users";
import { mediaInUse, STORES, type ContentKind, type ListedKind } from "@/lib/admin/stores";
import { createEvent } from "@/lib/events/store";
import { closeOpenOrders } from "@/lib/payments/bookings";
import type { AdminItem } from "@/lib/payments/items";
import { isRateLimited } from "@/lib/payments/rate-limit";
import { paymentsService } from "@/lib/payments/service";
import { createTrip } from "@/lib/trips/store";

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

/** Which form it is, from what the browser sent. */
function storeOf(kind: unknown) {
  if (typeof kind !== "string" || !Object.hasOwn(STORES, kind)) throw new Error("Unknown kind");
  return STORES[kind as ContentKind];
}
function listedStoreOf(kind: unknown) {
  if (kind === "site") throw new Error("There is only one");
  return storeOf(kind);
}
const pathOf = (kind: ListedKind) => (kind === "trip" ? "/admin/trips" : "/admin/events");

export async function newContent(kind: ListedKind, _: FormState, form: FormData): Promise<FormState> {
  const { db, session } = await requireOwner();
  const { word } = listedStoreOf(kind);
  const title = str(form.get("title"), 120).trim();
  if (!title) return { error: `Give the ${word} a name first.` };
  const id = await (kind === "trip" ? createTrip(db, title) : createEvent(db, title));
  await writeLog(db, session.user, `Created "${title}"`);
  redirect(`${pathOf(kind)}/${id}`);
}

export async function duplicate(kind: ListedKind, id: string) {
  const { db, session } = await requireOwner();
  const store = listedStoreOf(kind);
  const copy = await store.copy(db, str(id));
  if (!copy) redirect(pathOf(kind));
  await writeLog(db, session.user, `Copied to "${(await store.get(db, copy))?.draft.title}"`);
  redirect(`${pathOf(kind)}/${copy}`);
}

export async function saveContent(kind: ContentKind, id: string, rev: number, form: unknown) {
  const { db } = await requireOwner();
  return storeOf(kind).save(db, str(id), num(rev), form);
}

export async function publish(kind: ContentKind, id: string, rev: number) {
  const { db, session } = await requireOwner();
  const result = await storeOf(kind).publish(db, str(id), num(rev), session.user);
  if (result.ok) await changed(kind, id, "Put on the website:");
  return result;
}

export type ContentStep = "unpublish" | "cancel" | "archive" | "unarchive" | "delete";
export async function changeContent(kind: ContentKind, id: string, rev: number, step: ContentStep) {
  const { db } = await requireOwner();
  const store = listedStoreOf(kind);
  const title = (await store.get(db, str(id)))?.draft.title;
  const args = [db, str(id), num(rev)] as const;
  const result = step === "unpublish" ? await store.unpublish(...args)
    : step === "cancel" ? await store.cancel(...args)
    : step === "delete" ? await store.remove(db, str(id))
    : await store.archive(...args, step === "archive");
  if (!result.ok) return result;
  const DONE: Record<ContentStep, string> = { unpublish: "Took off the website", cancel: "Cancelled", archive: "Put away", unarchive: "Brought back", delete: "Deleted" };
  await changed(kind, id, DONE[step], title);
  return result;
}

export async function restore(kind: ContentKind, id: string, rev: number, versionId: string) {
  const { db } = await requireOwner();
  const result = await storeOf(kind).restore(db, str(id), num(rev), str(versionId));
  if (result.ok) await changed(kind, id, "Put back an earlier version of");
  return result;
}

async function changed(kind: ContentKind, id: string, what: string, title?: string) {
  const { db, session } = await requireOwner();
  const { items } = STORES[kind] as { items: (content: unknown) => AdminItem[] };
  const doc = await STORES[kind].get(db, id);
  await writeLog(db, session.user, `${what} "${title ?? doc?.draft.title}"`);
  refreshSite();
  // Stop people who are paying right now for something called off. A payment that still gets through is refunded by itself.
  const off = doc?.live ? items(doc.live).filter(({ cancelled, postponed }) => cancelled || postponed) : [];
  const service = off.length > 0 ? await paymentsService().catch(() => null) : null;
  if (service) for (const { key } of off) await closeOpenOrders(service, key);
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
