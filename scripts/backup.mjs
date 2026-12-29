/**
 * Saves the database (events, trips, text, bookings, logins) in one file:
 *
 *   npm run backup                 into ./backups
 *   npm run backup -- /some/place  somewhere else
 *
 * The newest 14 are kept. The files hold customers' names and numbers, so
 * never put them on GitHub or send them to anyone.
 */
import path from "node:path";
import { connect } from "./lib/connect.mjs";
import { backup } from "./lib/backup.mjs";

const { db, close } = await connect();
try {
  const { file, counts, deleted } = await backup(db, path.resolve(process.argv[2] ?? "backups"));
  console.log(`Saved ${file}`);
  console.log(Object.entries(counts).map(([name, count]) => `${name}: ${count}`).join(", "));
  if (deleted > 0) console.log(`Deleted ${deleted} old ${deleted === 1 ? "backup" : "backups"}.`);
} finally {
  await close();
}
