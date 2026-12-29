/**
 * Creates the admin login, or sets a new password when it's forgotten:
 *
 *   npm run admin:password
 *
 * Run it on the computer or server that has .env.local. The password is asked
 * for here and never shown; only a hash of it goes into the database.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { MongoClient } from "mongodb";
import { hashPassword, MIN_PASSWORD } from "../src/lib/admin/password.ts";

// Just the reason, without a stack trace.
process.on("uncaughtException", ({ message }) => { console.error(message); process.exit(1); });

const { MONGODB_URI, MONGODB_DB } = process.env;
if (!MONGODB_URI || !MONGODB_DB) throw new Error("MONGODB_URI and MONGODB_DB are missing from .env.local.");

let hidden = false;
const output = new Writable({
  write(chunk, _, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
async function askSecret(question) {
  process.stdout.write(question);
  hidden = true;
  const answer = await terminal.question("");
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

const name = (await terminal.question("Login name (small letters, like akash): ")).trim().toLowerCase();
if (!/^[a-z0-9._-]{2,60}$/.test(name)) throw new Error("Use 2 or more small letters or numbers for the name.");
const password = await askSecret(`New password, at least ${MIN_PASSWORD} characters (nothing shows while you type): `);
if (password.length < MIN_PASSWORD) throw new Error(`Use at least ${MIN_PASSWORD} characters.`);
if ((await askSecret("Type it again: ")) !== password) throw new Error("The two passwords are different. Nothing was changed.");
terminal.close();

const client = await new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10_000 }).connect();
try {
  const db = client.db(MONGODB_DB);
  await db.collection("admin_users").updateOne(
    { _id: name },
    { $set: { passwordHash: await hashPassword(password), updatedAt: new Date() }, $setOnInsert: { role: "owner" } },
    { upsert: true },
  );
  await db.collection("admin_sessions").deleteMany({ user: name });
  console.log(`Done. Log in at /admin with the name "${name}" (database: ${MONGODB_DB}).`);
} finally {
  await client.close();
}
