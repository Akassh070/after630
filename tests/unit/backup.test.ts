import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { backup, check, restore } from "../../scripts/lib/backup.mjs";

let server: MongoMemoryServer;
let client: MongoClient;
let folder: string;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });

const bookings = Array.from({ length: 1201 }, (_, n) => ({
  _id: `a630_${n}` as never, createdAt: new Date(1_800_000_000_000 + n), customer: { name: `नेहा ${n}`, phone: "9876543210" }, amountINR: n, note: "line\nbreak \u2028 \"quote\"", nested: [{ ok: true, none: null }], rate: 1.5,
}));
beforeEach(async () => {
  for (const name of ["from", "to"]) await client.db(name).dropDatabase();
  const db = client.db("from");
  await db.collection("bookings").insertMany(bookings);
  await db.collection("bookings").createIndex({ requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: "string" } } });
  await db.collection("empty").createIndex({ at: 1 }, { expireAfterSeconds: 60 });
  await db.collection("admin_users").insertOne({ _id: "akash" as never, role: "owner" });
  await db.collection("admin_sessions").insertOne({ _id: "secret" as never });
  folder = await mkdtemp(path.join(tmpdir(), "backup-"));
  return () => rm(folder, { recursive: true, force: true });
});
const indexes = async (db: string, name: string) => (await client.db(db).collection(name).indexes());

describe("backup and restore", () => {
  it("brings everything back exactly, except open logins", async () => {
    const { file, counts } = await backup(client.db("from"), folder);
    expect(counts).toEqual({ admin_users: 1, bookings: 1201, empty: 0 });
    expect((await stat(file)).mode & 0o777).toBe(0o600);
    await restore(client.db("to"), file);
    expect(await client.db("to").collection("bookings").find().sort({ createdAt: 1 }).toArray()).toEqual(bookings);
    for (const name of ["bookings", "empty"]) expect(await indexes("to", name)).toEqual(await indexes("from", name));
    expect(await client.db("to").collection("admin_sessions").countDocuments()).toBe(0);
  });

  it("never writes into a database that has something in it", async () => {
    const { file } = await backup(client.db("from"), folder);
    await client.db("to").collection("anything").insertOne({ a: 1 });
    await expect(restore(client.db("to"), file)).rejects.toThrow("isn't empty");
    await expect(restore(client.db("from"), file)).rejects.toThrow("isn't empty");
    expect(await client.db("to").collection("bookings").countDocuments()).toBe(0);
  });

  it("notices a damaged or cut-off file before touching the database", async () => {
    const { file } = await backup(client.db("from"), folder);
    const bytes = await readFile(file);
    await writeFile(file, bytes.subarray(0, bytes.length / 2));
    await expect(check(file)).rejects.toThrow("can't be read");
    await expect(restore(client.db("to"), file)).rejects.toThrow("can't be read");
    await expect(restore(client.db("to"), path.join(folder, "nothing.gz"))).rejects.toThrow("can't be read");
    expect(await client.db("to").listCollections().toArray()).toEqual([]);
  });

  it("keeps the newest 14, and leaves other files alone", async () => {
    await writeFile(path.join(folder, "from_live-2026-01-01-00-00-00.jsonl.gz"), "another database");
    await writeFile(path.join(folder, "notes.txt"), "mine");
    for (let day = 1; day <= 16; day += 1) await backup(client.db("from"), folder, { now: new Date(Date.UTC(2027, 0, day)) });
    const files = (await readdir(folder)).sort();
    expect(files.filter((name) => name.startsWith("from-"))).toHaveLength(14);
    expect(files).toContain("from-2027-01-16-00-00-00.jsonl.gz");
    expect(files).not.toContain("from-2027-01-02-00-00-00.jsonl.gz");
    expect(files).toEqual(expect.arrayContaining(["from_live-2026-01-01-00-00-00.jsonl.gz", "notes.txt"]));
  });

  it("works from the command line", async () => {
    const run = (script: string, db: string, ...args: string[]) => promisify(execFile)("node", [`scripts/${script}.mjs`, ...args], { env: { ...process.env, MONGODB_URI: server.getUri(), MONGODB_DB: db } });
    expect((await run("backup", "from", folder)).stdout).toContain("bookings: 1201");
    const [file] = await readdir(folder);
    expect((await run("restore", "to", path.join(folder, file))).stdout).toContain('"to" now holds everything');
    await expect(run("restore", "to", path.join(folder, file))).rejects.toThrow("isn't empty");
  });
});
