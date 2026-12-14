import { describe, expect, it } from "vitest";
import { events, type CommunityEvent } from "@/content/events";
import { eventStatus, getEvent, upcomingEvents } from "@/lib/events/repository";
import sitemap from "@/app/sitemap";

describe("community events", () => {
  const gathering = events[0];

  it("keeps drafts and finished events out of upcoming listings", () => {
    expect(upcomingEvents([])).toEqual([]);
    expect(upcomingEvents([
      { ...gathering, published: false },
      { ...gathering, status: "Completed" },
      { ...gathering, status: "Cancelled" },
      gathering,
    ])).toEqual([gathering]);
  });

  it("orders known dates before undated gatherings", () => {
    const dated = { ...gathering, startsAt: "2030-01-01T12:00:00+05:30" };
    const undated = { ...gathering, startsAt: undefined };
    expect(upcomingEvents([undated, dated, gathering])).toEqual([gathering, dated, undated]);
  });

  it("uses the end instant without overwriting a cancellation", () => {
    const event: CommunityEvent = { ...gathering, endsAt: "2027-01-01T18:30:00+05:30" };
    const end = Date.parse("2027-01-01T13:00:00Z");
    expect(eventStatus(event, end - 1)).toBe("Coming soon");
    expect(eventStatus(event, end)).toBe("Completed");
    expect(eventStatus({ ...event, status: "Cancelled" }, end)).toBe("Cancelled");
  });

  it("uses canonical event paths and public content only", () => {
    const urls = sitemap().map(entry => new URL(entry.url).pathname);
    expect(urls).toContain("/events");
    expect(urls).not.toContain("/experiences");
    expect(getEvent("missing")).toBeUndefined();
    for (const event of events) {
      expect(urls.includes("/events/" + event.slug)).toBe(event.published);
      expect(Boolean(getEvent(event.slug))).toBe(event.published);
    }
  });
});
