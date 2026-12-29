import { MongoClient } from "mongodb";

// Just the reason, without a stack trace.
process.on("uncaughtException", ({ message }) => { console.error(message); process.exit(1); });

/** The database from .env.local, or from MONGODB_DB written in front of the command. */
export async function connect() {
  const { MONGODB_URI, MONGODB_DB } = process.env;
  if (!MONGODB_URI || !MONGODB_DB) throw new Error("MONGODB_URI and MONGODB_DB are missing from .env.local.");
  const client = await new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10_000 }).connect();
  return { db: client.db(MONGODB_DB), close: () => client.close() };
}
