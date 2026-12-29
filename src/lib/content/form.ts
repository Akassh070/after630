/** What every admin form needs: reading untrusted input, and tidying it. No database here. */

/** `position`: CSS object-position, so faces aren't cut off. */
export type Photo = { src: string; alt: string; position?: string };
/** Something to fix before publishing. `at` is the part of the form to open. */
export type Issue = { at: string; text: string };

export const text = (value: unknown, max = 3_000) => (typeof value === "string" ? value.slice(0, max) : "");
export const list = (value: unknown) => (Array.isArray(value) ? value.slice(0, 80) : []);
export const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
export const lines = (value: unknown) => list(value).map((item) => text(item, 500));
export const pairs = (value: unknown) => list(value).map((item): [string, string] => [text(list(item)[0], 300), text(list(item)[1])]);
export const whole = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < 10_000_000 ? value : undefined);
export const PUBLIC_ID = /^[\w\-./]{1,200}$/;

export function cleanPhoto(value: unknown): Photo {
  const photo = record(value);
  const src = text(photo.src, 220);
  const position = text(photo.position, 20);
  return {
    src: src.startsWith("cloudinary:") && PUBLIC_ID.test(src.slice(11)) ? src : "",
    alt: text(photo.alt, 300),
    ...(/^\d{1,3}% \d{1,3}%$/.test(position) ? { position } : {}),
  };
}
export const photos = (value: unknown) => list(value).map(cleanPhoto).filter(({ src }) => src);

export function httpsUrl(value: unknown): string | undefined {
  try {
    const url = new URL(text(value, 1_000).trim());
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** MongoDB would save undefined as null. */
export const withoutUndefined = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

export const trim = (value: string) => value.replace(/\s+/g, " ").trim();
/** Without empty rows. */
export const rows = (items: string[]) => items.map(trim).filter(Boolean);
export const both = (items: [string, string][]) => items.map(([a, b]): [string, string] => [trim(a), trim(b)]).filter(([a, b]) => a || b);

/** A real calendar day, like "2027-01-17". */
export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  // JavaScript turns 31 February into 3 March: refuse that.
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** Small letters, numbers and single dashes. */
export const isSlug = (slug: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
/** "Strangers & Stories 3.0" → "strangers-and-stories-3-0" */
export function slugFrom(title: string): string {
  return title.toLowerCase().replace(/&/g, " and ").normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}

/** For a new row that needs its own ID, made in the browser. */
export const newRowId = () => `p${Math.random().toString(36).slice(2, 12)}`;
