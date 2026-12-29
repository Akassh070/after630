import { createHash, randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { hashPassword, verifyPassword } from "./password";

/** "helper" only sees the guest list, without phone numbers or money. Everything else needs the owner. */
export type Role = "owner" | "helper";
export type AdminUser = { _id: string; role: Role; passwordHash: string; updatedAt: Date };
type SessionDoc = { _id: string; user: string; device: string; createdAt: Date; expiresAt: Date };
export type Session = { user: string; role: Role; id: string };

const SESSION_DAYS = 30;
const users = (db: Db) => db.collection<AdminUser>("admin_users");
const sessions = (db: Db) => db.collection<SessionDoc>("admin_sessions");
/** The database only holds this, so a leaked copy of it can't be used to log in. */
const sessionId = (token: string) => createHash("sha256").update(token).digest("hex");
export const cleanName = (name: string) => name.trim().toLowerCase().slice(0, 60);

/** Checks the password and starts a session. Null when either is wrong. */
export async function logIn(db: Db, name: string, password: string, device: string): Promise<{ token: string; expiresAt: Date } | null> {
  const user = await users(db).findOne({ _id: cleanName(name) });
  if (!(await verifyPassword(password.slice(0, 200), user?.passwordHash)) || !user) return null;
  const token = randomBytes(32).toString("base64url");
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_DAYS * 86_400_000);
  // MongoDB deletes finished sessions by itself.
  await sessions(db).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await sessions(db).insertOne({ _id: sessionId(token), user: user._id, device: device.slice(0, 200), createdAt, expiresAt });
  return { token, expiresAt };
}

export async function readSession(db: Db, token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const session = await sessions(db).findOne({ _id: sessionId(token), expiresAt: { $gt: new Date() } });
  const user = session && (await users(db).findOne({ _id: session.user }));
  return user ? { user: user._id, role: user.role, id: session._id } : null;
}

export const listSessions = (db: Db, user: string) => sessions(db).find({ user, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(20).toArray();
export const logOut = (db: Db, id: string) => sessions(db).deleteOne({ _id: id });
export const logOutOthers = (db: Db, { user, id }: Session) => sessions(db).deleteMany({ user, _id: { $ne: id } });

/** Every other device is logged out too. False when the current password is wrong. */
export async function changePassword(db: Db, session: Session, current: string, next: string): Promise<boolean> {
  const user = await users(db).findOne({ _id: session.user });
  if (!user || !(await verifyPassword(current.slice(0, 200), user.passwordHash))) return false;
  await users(db).updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(next), updatedAt: new Date() } });
  await logOutOthers(db, session);
  return true;
}

export const listHelpers = (db: Db) => users(db).find({ role: "helper" }).project<{ _id: string }>({ _id: 1 }).sort({ _id: 1 }).toArray();
/** False when the name is taken. */
export async function addHelper(db: Db, name: string, password: string): Promise<boolean> {
  const passwordHash = await hashPassword(password);
  const { upsertedCount } = await users(db).updateOne({ _id: cleanName(name) }, { $setOnInsert: { role: "helper", passwordHash, updatedAt: new Date() } }, { upsert: true });
  return upsertedCount === 1;
}
/** Their phone is logged out at once. */
export async function removeHelper(db: Db, name: string): Promise<boolean> {
  const { deletedCount } = await users(db).deleteOne({ _id: name, role: "helper" });
  if (deletedCount === 1) await sessions(db).deleteMany({ user: name });
  return deletedCount === 1;
}

type LogEntry = { at: Date; by: string; text: string };
const log = (db: Db) => db.collection<LogEntry>("admin_log");
export async function writeLog(db: Db, by: string, text: string): Promise<void> {
  await log(db).insertOne({ at: new Date(), by, text });
}
export const readLog = (db: Db) => log(db).find({}).sort({ _id: -1 }).limit(100).toArray();
