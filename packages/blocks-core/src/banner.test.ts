import { describe, expect, it } from "vitest";
import { BANNER_COUNTDOWN_PARTS, bannerRemaining, blockBannerStyles } from "./banner.js";

describe("blockBannerStyles", () => {
  it("defaults to a bar on the page's surface", () => {
    expect(blockBannerStyles()).toBe("block-banner block-banner--bar block-banner--tone-default");
  });

  it("names every variant and tone, brand included, and the dismiss button", () => {
    expect(blockBannerStyles({ variant: "floating", tone: "brand", dismissible: true })).toBe(
      "block-banner block-banner--floating block-banner--tone-brand block-banner--dismissible",
    );
    expect(blockBannerStyles({ variant: "card", tone: "inverse" })).toBe(
      "block-banner block-banner--card block-banner--tone-inverse",
    );
    expect(blockBannerStyles({ tone: "subtle" })).toContain("block-banner--tone-subtle");
    expect(blockBannerStyles({ tone: "none" })).toContain("block-banner--tone-none");
  });
});

describe("bannerRemaining", () => {
  const now = Date.UTC(2026, 11, 12, 12, 0, 0);

  it("counts down to milliseconds since the epoch", () => {
    expect(bannerRemaining(now + 90_000, now)).toBe(90_000);
  });

  it("reads an ISO 8601 date-time", () => {
    expect(bannerRemaining("2026-12-13T12:00:00Z", now)).toBe(86_400_000);
    expect(bannerRemaining("2026-12-12T13:30:00+01:00", now)).toBe(30 * 60_000);
  });

  it("never goes below none once the end has passed", () => {
    expect(bannerRemaining(now - 1, now)).toBe(0);
    expect(bannerRemaining(now, now)).toBe(0);
    expect(bannerRemaining("2020-01-01T00:00:00Z", now)).toBe(0);
  });

  it("drops a fraction of a millisecond, so Timer starts from a whole number", () => {
    expect(bannerRemaining(now + 1500.75, now)).toBe(1500);
  });

  it("treats a date it can't read as ended", () => {
    expect(bannerRemaining("next Tuesday", now)).toBe(0);
    expect(bannerRemaining(Number.NaN, now)).toBe(0);
    expect(bannerRemaining(now + 1000, Number.NaN)).toBe(0);
  });
});

describe("BANNER_COUNTDOWN_PARTS", () => {
  it("shows days, hours, minutes and seconds", () => {
    expect(BANNER_COUNTDOWN_PARTS).toEqual(["days", "hours", "minutes", "seconds"]);
  });
});
