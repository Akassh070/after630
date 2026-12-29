import { createReadStream, createWriteStream } from "node:fs";
import { chmod, mkdir, readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";
import { BSON } from "mongodb";

/**
 * One compressed file per backup, one JSON line per document. The last line
 * holds the counts, so a file that was cut off is noticed.
 */
const { EJSON } = BSON;
/** Logins that are open right now. They're worthless later. */
const SKIP = ["admin_sessions"];
// Two rare characters count as line ends when reading, so they're written as codes.
const write = (value) => `${EJSON.stringify(value, { relaxed: false }).replace(/[\u2028\u2029]/g, (end) => `\\u${end.charCodeAt(0).toString(16)}`)}\n`;

/** Saves the whole database into `folder`, checks the file, then deletes all but the newest `keep`. */
export async function backup(db, folder, { keep = 14, now = new Date() } = {}) {
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const file = path.join(folder, `${db.databaseName}-${now.toISOString().slice(0, 19).replace(/[:T]/g, "-")}.jsonl.gz`);
  const unfinished = `${file}.part`;
  const names = (await db.listCollections({ type: "collection" }, { nameOnly: true }).toArray()).map(({ name }) => name).filter((name) => !SKIP.includes(name) && !name.startsWith("system.")).sort();
  const counts = {};
  async function* lines() {
    yield write({ backup: 1, database: db.databaseName, at: now });
    for (const name of names) {
      counts[name] = 0;
      const indexes = (await db.collection(name).indexes()).filter((index) => index.name !== "_id_");
      yield write({ collection: name, indexes });
      for await (const document of db.collection(name).find()) {
        counts[name] += 1;
        yield write({ in: name, document });
      }
    }
    yield write({ end: counts });
  }
  try {
    // Customers' names and numbers are inside: only the owner of the file may read it.
    await pipeline(Readable.from(lines()), createGzip(), createWriteStream(unfinished, { mode: 0o600 }));
    await chmod(unfinished, 0o600);
    await check(unfinished);
    await rename(unfinished, file);
  } catch (error) {
    await rm(unfinished, { force: true });
    throw error;
  }
  const mine = new RegExp(`^${db.databaseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-\\d{4}(-\\d\\d){5}\\.jsonl\\.gz$`);
  const old = (await readdir(folder)).filter((name) => mine.test(name)).sort().slice(0, -keep);
  for (const name of old) await rm(path.join(folder, name));
  return { file, counts, deleted: old.length };
}

async function* read(file) {
  const input = createReadStream(file);
  const unzipped = createGunzip();
  // Errors of the first stream don't reach the second one by themselves.
  input.on("error", (error) => unzipped.destroy(error));
  for await (const line of createInterface({ input: input.pipe(unzipped), crlfDelay: Infinity })) yield EJSON.parse(line, { relaxed: false });
}

/** Reads a whole backup and throws if anything is missing. */
export async function check(file) {
  const seen = {};
  let head, end;
  try {
    for await (const line of read(file)) {
      if (line.backup) head = line;
      else if (line.collection) seen[line.collection] = 0;
      else if (line.in) seen[line.in] += 1;
      else if (line.end) end = line.end;
    }
  } catch (error) {
    throw new Error(`This backup can't be read: ${error.message}`);
  }
  const plain = (counts) => JSON.stringify(Object.entries(counts).map(([name, count]) => [name, Number(count)]).sort());
  if (!head || !end || plain(end) !== plain(seen)) throw new Error("This backup isn't complete.");
  return { database: head.database, at: head.at, counts: seen };
}

/** Puts a backup into an empty database. Never touches one that has anything in it. */
export async function restore(db, file) {
  const { counts, at, database } = await check(file);
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (await db.collection(name).findOne({})) throw new Error(`"${db.databaseName}" isn't empty (there is something in "${name}"). Nothing was changed. Use a new database name.`);
  }
  let batch = [];
  let current = "";
  const flush = async () => { if (batch.length > 0) await db.collection(current).insertMany(batch); batch = []; };
  for await (const line of read(file)) {
    if (line.collection) {
      await flush();
      current = line.collection;
      for (const { key, ...options } of line.indexes) await db.collection(current).createIndex(key, options);
    } else if (line.in) {
      batch.push(line.document);
      if (batch.length === 500) await flush();
    }
  }
  await flush();
  for (const [name, count] of Object.entries(counts)) {
    const found = await db.collection(name).countDocuments();
    if (found !== count) throw new Error(`"${name}" has ${found} of ${count} documents. Don't use this database.`);
  }
  return { counts, at, database };
}
