import { describe, expect, it } from "vitest";
import { blockFeatureTabsStyles, featureTabsIndex, featureTabsValue } from "./feature-tabs.js";
import * as core from "./index.js";

describe("blockFeatureTabsStyles", () => {
  it("defaults to tabs, the media at the end and the heading at the start", () => {
    expect(blockFeatureTabsStyles()).toBe(
      "block-feature-tabs block-feature-tabs--tabs block-feature-tabs--media-end block-feature-tabs--align-start",
    );
  });

  it("names every variant, media position and alignment", () => {
    expect(
      blockFeatureTabsStyles({ variant: "accordion", mediaPosition: "start", align: "center" }),
    ).toBe(
      "block-feature-tabs block-feature-tabs--accordion block-feature-tabs--media-start block-feature-tabs--align-center",
    );
  });

  it("is exported from the package", () => {
    expect(core.blockFeatureTabsStyles).toBe(blockFeatureTabsStyles);
    expect(core.featureTabsValue).toBe(featureTabsValue);
    expect(core.featureTabsIndex).toBe(featureTabsIndex);
  });
});

describe("featureTabsValue", () => {
  it("is the item's id when it has one", () => {
    expect(featureTabsValue({ id: "sync", label: "Live sync" }, 2)).toBe("sync");
    // An empty id is still an id.
    expect(featureTabsValue({ id: "", label: "Live sync" }, 2)).toBe("");
  });

  it("falls back to the label when that is text", () => {
    expect(featureTabsValue({ label: "Live sync" }, 2)).toBe("Live sync");
  });

  it("falls back to the position when the label is markup", () => {
    expect(featureTabsValue({ label: { type: "span" } }, 2)).toBe("2");
    expect(featureTabsValue({}, 0)).toBe("0");
  });
});

describe("featureTabsIndex", () => {
  const values = ["sync", "share", "export"];

  it("finds the item the value names", () => {
    expect(featureTabsIndex(values, "share")).toBe(1);
    expect(featureTabsIndex(values, "export")).toBe(2);
  });

  it("selects the first item when the value is unset or names none", () => {
    expect(featureTabsIndex(values, undefined)).toBe(0);
    expect(featureTabsIndex(values, null)).toBe(0);
    expect(featureTabsIndex(values, "missing")).toBe(0);
  });

  it("selects nothing only when there is nothing", () => {
    expect(featureTabsIndex([], "sync")).toBe(-1);
    expect(featureTabsIndex([], undefined)).toBe(-1);
  });
});
