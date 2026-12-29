import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { readSession } from "./users";

export const SESSION_COOKIE = "a630_admin";

/** The database, for the admin panel. It can't work without one. */
export async function adminDb() {
  const db = await getDb();
  if (!db) throw new Error("The admin panel needs MONGODB_URI and MONGODB_DB.");
  return db;
}

export const getSession = cache(async () => readSession(await adminDb(), (await cookies()).get(SESSION_COOKIE)?.value));

/** For the guest list, which helpers may use too. */
export async function requireStaff() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return { session, db: await adminDb() };
}

/** First line of every other admin page and action. A layout alone isn't enough: Next doesn't run it again for each page. */
export async function requireOwner() {
  const staff = await requireStaff();
  if (staff.session.role !== "owner") redirect("/admin/guests");
  return staff;
}
