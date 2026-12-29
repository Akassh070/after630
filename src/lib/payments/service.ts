import "server-only";
import { MongoClient, type Db } from "mongodb";
import { ensureIndexes } from "./bookings";
import { cashfreeGateway } from "./cashfree";
import { paymentsConfig } from "./config";

// Kept on globalThis so `next dev` reloads don't open a new connection each time.
const cache = globalThis as typeof globalThis & { after630Db?: Promise<Db> };

function connect(uri: string, name: string): Promise<Db> {
  cache.after630Db ??= (async () => {
    const client = await new MongoClient(uri, { serverSelectionTimeoutMS: 8_000, socketTimeoutMS: 5_000, waitQueueTimeoutMS: 5_000 }).connect();
    const db = client.db(name);
    await ensureIndexes(db);
    return db;
  })().catch((error) => {
    cache.after630Db = undefined; // try again on the next request
    throw error;
  });
  return cache.after630Db;
}

/** Everything the payment routes need, or null when online payment isn't set up. */
export async function paymentsService() {
  const config = paymentsConfig();
  if (!config) return null;
  return { config, gateway: cashfreeGateway(config), baseUrl: config.baseUrl, db: await connect(config.mongoUri, config.dbName) };
}
