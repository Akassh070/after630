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

/** First line of every admin page and action. A layout alone isn't enough: Next doesn't run it again for each page. */
export async function requireOwner() {
  const session = await getSession();
  if (session?.role !== "owner") redirect("/admin/login");
  return { session, db: await adminDb() };
}
