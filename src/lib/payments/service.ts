import "server-only";
import type { Db } from "mongodb";
import { getDb } from "@/lib/db";
import { ensureIndexes } from "./bookings";
import { cashfreeGateway } from "./cashfree";
import { paymentsConfig } from "./config";

let indexes: Promise<void> | undefined;

async function paymentsDb(): Promise<Db> {
  const db = await getDb()!;
  indexes ??= ensureIndexes(db).catch((error) => {
    indexes = undefined; // try again on the next request
    throw error;
  });
  await indexes;
  return db;
}

/** Everything the payment routes need, or null when online payment isn't set up. */
export async function paymentsService() {
  const config = paymentsConfig();
  if (!config) return null;
  return { config, gateway: cashfreeGateway(config), baseUrl: config.baseUrl, db: await paymentsDb() };
}
