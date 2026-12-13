import { describe, expect, it } from "vitest";
import { activeFilterCountLabel } from "./category-filters.js";
import { billingCardHeadingLevel } from "./billing-overview.js";
import { filterCountLabel } from "./filter.js";
import { productGridCardLevel } from "./product-grid.js";
import { productReviewsLabel } from "./product.js";
import { resourceSelectedLabel } from "./resource-page.js";
import { serviceHeadingLevels } from "./service-status.js";
import { blockCountLabel, blockHeadingLevelBelow, type BlockHeadingLevel } from "./shared.js";

const LEVELS: BlockHeadingLevel[] = [1, 2, 3, 4, 5, 6];

describe("blockHeadingLevelBelow", () => {
  it("is one below a title, the same level without one, and never past 6", () => {
    expect(LEVELS.map((level) => blockHeadingLevelBelow(level))).toEqual([2, 3, 4, 5, 6, 6]);
    expect(LEVELS.map((level) => blockHeadingLevelBelow(level, true))).toEqual([2, 3, 4, 5, 6, 6]);
    expect(LEVELS.map((level) => blockHeadingLevelBelow(level, false))).toEqual(LEVELS);
    // A level out of range is brought into it.
    expect(blockHeadingLevelBelow(0, false)).toBe(1);
    expect(blockHeadingLevelBelow(9)).toBe(6);
  });

  it("is what each block's own level is", () => {
    for (const level of LEVELS) {
      for (const hasTitle of [true, false]) {
        const below = blockHeadingLevelBelow(level, hasTitle);
        expect(billingCardHeadingLevel(level, hasTitle)).toBe(below);
        expect(productGridCardLevel(level, hasTitle)).toBe(below);
        const levels = serviceHeadingLevels(level, hasTitle);
        expect(levels.group).toBe(below);
        expect(levels.incident(true)).toBe(blockHeadingLevelBelow(below));
        expect(levels.incident(false)).toBe(below);
      }
    }
  });
});

describe("blockCountLabel", () => {
  it("replaces every {count}, and leaves a template without one alone", () => {
    expect(blockCountLabel("Selected: {count}", 3)).toBe("Selected: 3");
    expect(blockCountLabel("{count} of {count}", 0)).toBe("0 of 0");
    expect(blockCountLabel("None", 4)).toBe("None");
  });

  it("is what each block's own label is", () => {
    const template = "{count} left, {count} in all";
    const label = blockCountLabel(template, 12);
    expect(filterCountLabel(template, 12)).toBe(label);
    expect(activeFilterCountLabel(template, 12)).toBe(label);
    expect(productReviewsLabel(template, 12)).toBe(label);
    expect(resourceSelectedLabel(template, 12)).toBe(label);
  });
});
