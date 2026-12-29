"use client";

import { useEffect, useState } from "react";

const cache = new Map<string, { at: number; seats: Promise<number | null> }>();

function fetchSeats(query: string): Promise<number | null> {
  const known = cache.get(query);
  if (known && Date.now() - known.at < 20_000) return known.seats;
  const seats = fetch(`/api/payments/availability?${query}`)
    .then((response) => (response.ok ? response.json() : { seatsLeft: null }))
    .then(({ seatsLeft }) => seatsLeft as number | null)
    .catch(() => null);
  cache.set(query, { at: Date.now(), seats });
  return seats;
}

/** Online seats left: undefined while loading, null when it can't be paid for online right now. */
export function useSeatsLeft(query: string | null): number | null | undefined {
  const [result, setResult] = useState<{ query: string; seats: number | null }>();
  useEffect(() => {
    if (!query) return;
    let current = true;
    fetchSeats(query).then((seats) => { if (current) setResult({ query, seats }); });
    return () => { current = false; };
  }, [query]);
  return result && result.query === query ? result.seats : undefined;
}
