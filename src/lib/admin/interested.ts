import { randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { normalizePhone } from "@/lib/payments/validation";

/** People who asked on WhatsApp and may join later. The owner fills this in by hand. */
export type Interested = { _id: string; name: string; phone: string; about: string; note: string; at: Date };

const list = (db: Db) => db.collection<Interested>("interested");
const clean = (value: string, max: number) => value.trim().slice(0, max);

export async function addInterested(db: Db, form: { name: string; phone: string; about: string; note: string }): Promise<boolean> {
  const name = clean(form.name, 60);
  const phone = normalizePhone(form.phone);
  if (!name || !phone) return false;
  await list(db).insertOne({ _id: randomBytes(9).toString("base64url"), name, phone, about: clean(form.about, 120), note: clean(form.note, 500), at: new Date() });
  return true;
}
export const listInterested = (db: Db) => list(db).find({}).sort({ at: -1 }).limit(1_000).toArray();
export const removeInterested = (db: Db, id: string) => list(db).deleteOne({ _id: id });
