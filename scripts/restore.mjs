/**
 * Puts a backup into a new, empty database:
 *
 *   MONGODB_DB=after630_restored npm run restore -- backups/after630-....jsonl.gz
 *
 * It refuses a database that has anything in it. Afterwards, write the new
 * name as MONGODB_DB in .env.local and restart the website.
 */
import path from "node:path";
import { connect } from "./lib/connect.mjs";
import { restore } from "./lib/backup.mjs";

const file = process.argv[2];
if (!file) throw new Error("Write which backup: npm run restore -- backups/….jsonl.gz");
const { db, close } = await connect();
try {
  const { counts, at } = await restore(db, path.resolve(file));
  console.log(`Done. "${db.databaseName}" now holds everything from ${at.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.`);
  console.log(Object.entries(counts).map(([name, count]) => `${name}: ${count}`).join(", "));
} finally {
  await close();
}
