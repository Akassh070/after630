"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Reads ?departure=<id> (the homepage's date links) and reports it once.
 * Kept apart from EnquirySection so only this empty component needs a
 * Suspense boundary; the booking card itself stays in the static HTML.
 */
export default function DepartureFromUrl({ onDeparture }: { onDeparture: (id: string) => void }) {
  const id = useSearchParams().get("departure");
  useEffect(() => {
    if (id) onDeparture(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the URL's value changes
  }, [id]);
  return null;
}
