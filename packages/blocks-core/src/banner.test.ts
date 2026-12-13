import { describe, expect, it } from "vitest";
import { BANNER_COUNTDOWN_PARTS, bannerRemaining, blockBannerStyles } from "./banner.js";
import { COUNTDOWN_PARTS, countdownRemaining } from "./countdown.js";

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

describe("the countdown's names", () => {
  it("are the shared countdown's, as the ports import them", () => {
    expect(bannerRemaining).toBe(countdownRemaining);
    expect(BANNER_COUNTDOWN_PARTS).toBe(COUNTDOWN_PARTS);
  });
});
