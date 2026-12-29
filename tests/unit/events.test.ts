import { describe, expect, it } from "vitest";
import { events, type CommunityEvent } from "@/content/events";
import { getEvent } from "@/lib/events/repository";
import { eventStatus, eventWord, lastGathering, missingDetails, upcomingEvents } from "@/lib/events/status";
import sitemap from "@/app/sitemap";
import { upcomingEvent } from "./upcoming-event.fixture";

describe("community events", () => {
  // An upcoming version of the real event (the real one is now completed).
  const gathering: CommunityEvent = { ...events[0], status: "Coming soon" };

  it("keeps drafts and finished events out of upcoming listings", () => {
    expect(upcomingEvents([])).toEqual([]);
    expect(upcomingEvents([
      { ...gathering, published: false },
      { ...gathering, status: "Completed" },
      { ...gathering, status: "Cancelled" },
      gathering,
    ])).toEqual([gathering]);
  });

  it("lists what an upcoming event still needs, and nothing for a finished one", () => {
    expect(missingDetails(gathering)).toEqual(expect.arrayContaining(["end time", "venue", "what's included", "refund rule"]));
    expect(missingDetails(gathering)).not.toContain("price");
    expect(missingDetails(events[0])).toEqual([]);
    expect(missingDetails(upcomingEvent, Date.parse("2027-01-01"))).toEqual([]);
  });

  it("says evening only when it is one", () => {
    expect(eventWord({ startsAt: "2027-01-17T18:30:00+05:30" })).toBe("evening");
    expect(eventWord({ startsAt: "2027-01-17T10:00:00+05:30" })).toBe("event");
    expect(eventWord({ startsAt: "2026-12-27" })).toBe("evening");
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

  it("picks the latest completed gathering that has a recap", () => {
    const completed = { ...gathering, status: "Completed" as const };
    const older = { ...completed, id: "older", startsAt: "2025-06-01" };
    expect(lastGathering([older, completed])).toBe(completed);
    expect(lastGathering([gathering])).toBeUndefined();
    expect(lastGathering([{ ...completed, recap: undefined }])).toBeUndefined();
    expect(lastGathering([{ ...completed, published: false }])).toBeUndefined();
  });

  it("the real event is completed and sold out, with 16–20 gallery photos and 4 homepage photos", () => {
    const [event] = events;
    expect(eventStatus(event)).toBe("Completed");
    expect(event.soldOut).toBe(true);
    expect(event.recap?.gallery.length).toBeGreaterThanOrEqual(16);
    expect(event.recap?.gallery.length).toBeLessThanOrEqual(20);
    expect(event.recap?.highlights).toHaveLength(4);
    expect(upcomingEvents(events)).toEqual([]);
  });

  it("uses canonical event paths and public content only", async () => {
    const urls = (await sitemap()).map(entry => new URL(entry.url).pathname);
    expect(urls).toContain("/events");
    expect(urls).not.toContain("/experiences");
    expect(await getEvent("missing")).toBeUndefined();
    for (const event of events) {
      expect(urls.includes("/events/" + event.slug)).toBe(event.published);
      expect(Boolean(await getEvent(event.slug))).toBe(event.published);
    }
  });
});
