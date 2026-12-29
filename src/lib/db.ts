import { MongoClient, type Db } from "mongodb";

// Kept on globalThis so `next dev` reloads don't open a new connection each time.
const cache = globalThis as typeof globalThis & { after630Db?: Promise<Db> };

/** The site's one database (events, bookings, admin login), or null when none is set up. Server only. */
export function getDb(): Promise<Db> | null {
  const uri = process.env.MONGODB_URI?.trim();
  const name = process.env.MONGODB_DB?.trim();
  if (!uri || !name) return null;
  cache.after630Db ??= (async () => {
    const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 8_000, socketTimeoutMS: 5_000, waitQueueTimeoutMS: 5_000 }).connect();
    return client.db(name);
  })().catch((error) => {
    cache.after630Db = undefined; // try again on the next request
    throw error;
  });
  return cache.after630Db;
}
