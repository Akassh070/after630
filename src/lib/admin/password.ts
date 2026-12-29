import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** Also run directly by scripts/admin-password.mjs, so keep it free of "@/" imports. */
const COST = { N: 32_768, r: 8, p: 3, maxmem: 128 * 1024 * 1024 };
export const MIN_PASSWORD = 12;

const derive = (password: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) => {
  scrypt(password.normalize("NFKC"), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key)));
});

/** Only this goes into the database, never the password. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [, salt, key] = (stored ?? "").split("$");
  // Do the same work when there's no such user, so the answer takes as long.
  const expected = Buffer.from(key ?? "", "base64");
  const actual = await derive(password, Buffer.from(salt ?? "none", "base64"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
