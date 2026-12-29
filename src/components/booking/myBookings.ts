/** Bookings made in this browser, newest first, per event or trip page. Only their IDs are kept. */
const KEEP = 5;
const keyFor = (path: string) => `after630:bookings:${path}`;

export function myBookings(path: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(keyFor(path)) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string").slice(0, KEEP) : [];
  } catch {
    return []; // storage is blocked in some private windows
  }
}

function save(path: string, ids: string[]) {
  try { localStorage.setItem(keyFor(path), JSON.stringify(ids.slice(0, KEEP))); } catch { /* same */ }
}

export function rememberBooking(path: string, id: string) {
  save(path, [id, ...myBookings(path).filter((known) => known !== id)]);
}

export function forgetBooking(path: string, id: string) {
  save(path, myBookings(path).filter((known) => known !== id));
}
