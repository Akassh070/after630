/** Counts requests per visitor in memory. Enough for one small server; it resets on restart. */
const windows = new Map<string, { count: number; ends: number }>();

export function isRateLimited(request: Pick<Request, "headers">, name: string, limit: number, windowMs: number, now = Date.now()): boolean {
  // The last address is the one our own proxy added; earlier ones can be faked.
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
  if (windows.size > 5_000) {
    for (const [key, { ends }] of windows) if (ends <= now) windows.delete(key);
  }
  const key = `${name}:${ip}`;
  const current = windows.get(key);
  if (!current || current.ends <= now) {
    windows.set(key, { count: 1, ends: now + windowMs });
    return false;
  }
  current.count += 1;
  return current.count > limit;
}
