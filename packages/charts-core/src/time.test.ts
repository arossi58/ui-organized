/**
 * Times on an axis: reading them, ticking them on whole intervals of local
 * time, and writing a span.
 */
import { describe, expect, it } from "vitest";

import { formatDuration, isMidnight, timeTicks, toTime } from "./time.js";

const at = (...parts: [number, number, number?, number?]) =>
  new Date(parts[0], parts[1], parts[2] ?? 1, parts[3] ?? 0).getTime();

describe("toTime", () => {
  it("reads a Date, ms since the epoch and a date string", () => {
    expect(toTime(new Date(2026, 2, 3))).toBe(at(2026, 2, 3));
    expect(toTime(at(2026, 2, 3))).toBe(at(2026, 2, 3));
    expect(toTime("2026-03-03T09:00:00Z")).toBe(Date.UTC(2026, 2, 3, 9));
  });

  it("takes a date alone as local midnight, not UTC's", () => {
    expect(toTime("2026-03-03")).toBe(at(2026, 2, 3));
  });

  it("is null for anything else", () => {
    for (const value of [null, undefined, "", "soon", Number.NaN, new Date("x"), {}]) {
      expect(toTime(value)).toBeNull();
    }
  });
});

describe("timeTicks", () => {
  const ticks = (from: number, to: number, count = 6) => timeTicks([from, to], count, "en-US");
  const text = (t: ReturnType<typeof ticks>) => t.values.map(t.format);

  it("ticks a few days on each midnight", () => {
    const t = ticks(at(2026, 2, 2, 10), at(2026, 2, 6));
    expect(t.values).toEqual([at(2026, 2, 3), at(2026, 2, 4), at(2026, 2, 5), at(2026, 2, 6)]);
    expect(text(t)).toEqual(["Mar 3", "Mar 4", "Mar 5", "Mar 6"]);
  });

  it("ticks a month on Mondays", () => {
    // 1 March 2026 is a Sunday.
    expect(text(ticks(at(2026, 2, 1), at(2026, 2, 31)))).toEqual([
      "Mar 2",
      "Mar 9",
      "Mar 16",
      "Mar 23",
      "Mar 30",
    ]);
  });

  it("ticks a year on months, with the year once it changes", () => {
    expect(text(ticks(at(2026, 0, 1), at(2026, 11, 31)))).toEqual([
      "Jan",
      "Mar",
      "May",
      "Jul",
      "Sep",
      "Nov",
    ]);
    expect(text(ticks(at(2025, 10, 1), at(2026, 2, 1)))).toEqual([
      "Nov 2025",
      "Dec 2025",
      "Jan 2026",
      "Feb 2026",
      "Mar 2026",
    ]);
  });

  it("ticks years, and hours, with the day once they cross one", () => {
    expect(text(ticks(at(2020, 0, 1), at(2026, 0, 1)))).toEqual(["2020", "2022", "2024", "2026"]);
    expect(text(ticks(at(2026, 2, 3, 8), at(2026, 2, 3, 20)))).toEqual([
      "9 AM",
      "12 PM",
      "3 PM",
      "6 PM",
    ]);
    expect(text(ticks(at(2026, 2, 2, 20), at(2026, 2, 3, 8)))[0]).toBe("Mar 2, 9 PM");
  });

  it("never puts more than `count` ticks on the axis", () => {
    for (const [from, to] of [
      [at(2026, 0, 1), at(2026, 0, 1, 5)],
      [at(2026, 0, 1), at(2026, 0, 20)],
      [at(2026, 0, 1), at(2027, 6, 1)],
      [at(1900, 0, 1), at(2026, 0, 1)],
    ] as const) {
      const t = ticks(from, to, 6);
      expect(t.values.length).toBeLessThanOrEqual(6);
      expect(t.values.length).toBeGreaterThan(0);
    }
  });
});

describe("formatDuration", () => {
  it("counts whole days between midnights, and the largest unit otherwise", () => {
    expect(formatDuration(at(2026, 2, 3), at(2026, 2, 7), "en-US")).toBe("4 days");
    expect(formatDuration(at(2026, 2, 3), at(2026, 2, 4), "en-US")).toBe("1 day");
    expect(formatDuration(at(2026, 2, 3), at(2026, 2, 4, 12), "en-US")).toBe("1.5 days");
    expect(formatDuration(at(2026, 2, 3, 9), at(2026, 2, 3, 15), "en-US")).toBe("6 hours");
    expect(formatDuration(at(2026, 2, 3, 9), at(2026, 2, 3, 9) + 45 * 60_000, "en-US")).toBe(
      "45 minutes",
    );
  });

  it("writes nothing for a span that runs backwards", () => {
    expect(formatDuration(at(2026, 2, 7), at(2026, 2, 3), "en-US")).toBe("–");
  });

  it("knows a midnight", () => {
    expect(isMidnight(at(2026, 2, 3))).toBe(true);
    expect(isMidnight(at(2026, 2, 3, 1))).toBe(false);
  });
});
