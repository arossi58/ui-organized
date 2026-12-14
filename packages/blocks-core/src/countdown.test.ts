import { describe, expect, it } from "vitest";
import { COUNTDOWN_PARTS, countdownRemaining } from "./countdown.js";
import * as core from "./index.js";

describe("countdownRemaining", () => {
  const now = Date.UTC(2026, 11, 12, 12, 0, 0);

  it("counts down to milliseconds since the epoch", () => {
    expect(countdownRemaining(now + 90_000, now)).toBe(90_000);
  });

  it("reads an ISO 8601 date-time", () => {
    expect(countdownRemaining("2026-12-13T12:00:00Z", now)).toBe(86_400_000);
    expect(countdownRemaining("2026-12-12T13:30:00+01:00", now)).toBe(30 * 60_000);
  });

  it("never goes below none once the end has passed", () => {
    expect(countdownRemaining(now - 1, now)).toBe(0);
    expect(countdownRemaining(now, now)).toBe(0);
    expect(countdownRemaining("2020-01-01T00:00:00Z", now)).toBe(0);
  });

  it("drops a fraction of a millisecond, so Timer starts from a whole number", () => {
    expect(countdownRemaining(now + 1500.75, now)).toBe(1500);
  });

  it("treats a date it can't read as ended", () => {
    expect(countdownRemaining("next Tuesday", now)).toBe(0);
    expect(countdownRemaining(Number.NaN, now)).toBe(0);
    expect(countdownRemaining(now + 1000, Number.NaN)).toBe(0);
  });
});

describe("COUNTDOWN_PARTS", () => {
  it("shows days, hours, minutes and seconds", () => {
    expect(COUNTDOWN_PARTS).toEqual(["days", "hours", "minutes", "seconds"]);
  });
});

describe("the package", () => {
  it("exports the countdown", () => {
    expect(core.countdownRemaining).toBe(countdownRemaining);
    expect(core.COUNTDOWN_PARTS).toBe(COUNTDOWN_PARTS);
  });
});
