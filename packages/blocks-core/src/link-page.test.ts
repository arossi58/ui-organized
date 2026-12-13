import { describe, expect, it } from "vitest";
import { blockLinkPageStyles, linkPageItemIntent, linkPageItemKey } from "./link-page.js";

describe("LinkPage", () => {
  it("defaults to the page's surface, filling the window", () => {
    expect(blockLinkPageStyles()).toBe(
      "block-link-page block-link-page--tone-default block-link-page--fill",
    );
    expect(blockLinkPageStyles({ tone: "inverse", fill: false })).toBe(
      "block-link-page block-link-page--tone-inverse",
    );
  });

  it("names every tone", () => {
    for (const tone of ["default", "subtle", "inverse", "none"] as const) {
      expect(blockLinkPageStyles({ tone })).toContain(`block-link-page--tone-${tone}`);
    }
  });

  it("keys a link by its id, or its label", () => {
    expect(linkPageItemKey({ label: "Docs" })).toBe("Docs");
    expect(linkPageItemKey({ id: "docs", label: "Docs" })).toBe("docs");
  });

  it("draws the featured link as the primary button, the rest secondary", () => {
    expect(linkPageItemIntent({ featured: true })).toBe("primary");
    expect(linkPageItemIntent({ featured: false })).toBe("secondary");
    expect(linkPageItemIntent({})).toBe("secondary");
  });
});
