import { describe, expect, it } from "vitest";
import { activeFilterCountLabel } from "./category-filters.js";
import { billingCardHeadingLevel } from "./billing-overview.js";
import { filterCountLabel } from "./filter.js";
import { productGridCardLevel } from "./product-grid.js";
import { productReviewsLabel } from "./product.js";
import { resourceSelectedLabel } from "./resource-page.js";
import { serviceHeadingLevels } from "./service-status.js";
import { formatCartLabel, nextCartFocus } from "./cart.js";
import { nextTodoFocus } from "./todo-list.js";
import {
  blockCountLabel,
  blockHeadingLevelBelow,
  blockLabel,
  blockNextFocus,
  blockUnreadLabel,
  type BlockHeadingLevel,
} from "./shared.js";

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

describe("blockLabel", () => {
  it("fills in the values it has, and leaves any other placeholder as written", () => {
    expect(blockLabel("Move {title} to {column}", { title: "Fix", column: "Done" })).toBe(
      "Move Fix to Done",
    );
    expect(blockLabel("{a} and {b}", { a: 1 })).toBe("1 and {b}");
    expect(blockLabel("{count} of {count}", { count: 0 })).toBe("0 of 0");
  });

  it("fills in once, so a value holding a placeholder is kept as it is", () => {
    expect(blockLabel("{title}, {start}", { title: "Plan {start}", start: "9:00" })).toBe(
      "Plan {start}, 9:00",
    );
  });

  it("is what Cart's own label is", () => {
    const values = { title: "Mug", count: 2 };
    expect(formatCartLabel("{count} x {title} {price}", values)).toBe(
      blockLabel("{count} x {title} {price}", values),
    );
  });
});

describe("blockUnreadLabel", () => {
  it("is the count in words, and empty for none", () => {
    expect(blockUnreadLabel("Unread: {count}", 3)).toBe("Unread: 3");
    expect(blockUnreadLabel("Unread: {count}", 0)).toBe("");
    expect(blockUnreadLabel("Unread: {count}", undefined)).toBe("");
    expect(blockUnreadLabel("Unread: {count}", -1)).toBe("");
  });
});

describe("blockNextFocus", () => {
  const items = ["a", "b", "c", "d"].map((id) => ({ id }));

  it("is the next item that stays, else the one before, else null", () => {
    expect(blockNextFocus(items, "b")).toBe("c");
    expect(blockNextFocus(items, "d")).toBe("c");
    expect(blockNextFocus(items, ["b", "c"])).toBe("d");
    expect(blockNextFocus(items, ["c", "d"])).toBe("b");
    expect(blockNextFocus(items, ["a", "b", "c", "d"])).toBeNull();
    expect(blockNextFocus([], "a")).toBeNull();
  });

  it("is the first item when nothing it holds is gone", () => {
    expect(blockNextFocus(items, "z")).toBe("a");
    expect(blockNextFocus(items, [])).toBe("a");
  });

  it("is what each block's own rule is", () => {
    for (const id of ["a", "b", "d", "z"]) {
      expect(nextCartFocus(items, id)).toBe(blockNextFocus(items, id));
      expect(nextTodoFocus(items, id)).toBe(blockNextFocus(items, id));
    }
  });
});
