import { describe, expect, it } from "vitest";
import { blockEventsStyles, eventKey, eventsColumns } from "./events.js";
import * as core from "./index.js";

describe("blockEventsStyles", () => {
  it("defaults to a list, with the heading at the start", () => {
    expect(blockEventsStyles()).toBe("block-events block-events--list block-events--align-start");
  });

  it("names every variant and alignment", () => {
    expect(blockEventsStyles({ variant: "cards", align: "center" })).toBe(
      "block-events block-events--cards block-events--align-center",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockEventsStyles).toBe(blockEventsStyles);
    expect(core.eventsColumns).toBe(eventsColumns);
    expect(core.eventKey).toBe(eventKey);
  });
});

describe("eventsColumns", () => {
  it("is three cards across unless told otherwise", () => {
    expect(eventsColumns()).toBe(3);
    expect(eventsColumns(2)).toBe(2);
    expect(eventsColumns(3)).toBe(3);
  });
});

describe("eventKey", () => {
  const event = { title: "Open studio", date: "14 March 2026, 18:00" };

  it("is the id, then the href", () => {
    expect(eventKey({ ...event, id: "studio", href: "/events/studio" })).toBe("studio");
    expect(eventKey({ ...event, href: "/events/studio" })).toBe("/events/studio");
  });

  it("is the title and the date otherwise, so a repeated event has two keys", () => {
    const again = { ...event, date: "21 March 2026, 18:00" };
    expect(eventKey(event)).toBe("Open studio\n14 March 2026, 18:00");
    expect(eventKey(again)).not.toBe(eventKey(event));
  });

  it("prefers the machine's date, and skips a title that is markup", () => {
    expect(eventKey({ ...event, dateTime: "2026-03-14T18:00" })).toBe(
      "Open studio\n2026-03-14T18:00",
    );
    expect(eventKey({ title: { markup: true }, date: "14 March" })).toBe("\n14 March");
  });
});
