import { describe, expect, it } from "vitest";
import type {
  BlockFilterChoiceGroupData,
  BlockFilterGroupData,
  BlockFilterRangeGroupData,
  BlockFilterSingleGroupData,
  BlockFiltersValueData,
} from "./commerce.js";
import {
  FILTER_RANGE,
  activeFilterCount,
  activeFilterCountLabel,
  activeFilterFocusIndex,
  activeFilterKey,
  activeFilters,
  blockCategoryFiltersStyles,
  clearFilters,
  filterGroupValues,
  filterOptionLabel,
  filterRange,
  filterValueLabel,
  removeActiveFilter,
  removeFilterLabel,
  setFilterRange,
  setFilterRangeEnd,
  toggleFilterValue,
} from "./category-filters.js";

const KIND: BlockFilterChoiceGroupData = {
  type: "checkbox",
  id: "kind",
  label: "Kind",
  options: [
    { value: "planters", label: "Planters", count: 12 },
    { value: "tools", label: "Tools" },
    { value: "seeds", label: "Seeds", count: 0 },
  ],
};
const RATING: BlockFilterSingleGroupData = {
  type: "radio",
  id: "rating",
  label: "Rating",
  options: [
    { value: "4", label: "4 stars and up" },
    { value: "3", label: "3 stars and up" },
  ],
};
const PRICE: BlockFilterRangeGroupData = {
  type: "range",
  id: "price",
  label: "Price",
  min: 0,
  max: 80,
  step: 5,
  valueLabel: "£{value}",
};
const GROUPS: BlockFilterGroupData[] = [KIND, RATING, PRICE];

describe("blockCategoryFiltersStyles", () => {
  it("defaults to responsive, with no content", () => {
    expect(blockCategoryFiltersStyles()).toBe(
      "block-category-filters block-category-filters--responsive",
    );
  });

  it("names inline, and content beside the panel", () => {
    expect(blockCategoryFiltersStyles({ variant: "inline" })).toBe(
      "block-category-filters block-category-filters--inline",
    );
    expect(blockCategoryFiltersStyles({ content: true })).toBe(
      "block-category-filters block-category-filters--responsive block-category-filters--with-content",
    );
  });
});

describe("filterGroupValues", () => {
  it("lists a group's chosen values in its options' order", () => {
    expect(filterGroupValues(KIND, { kind: ["seeds", "planters"] })).toEqual(["planters", "seeds"]);
  });

  it("drops what the group doesn't offer, and keeps one for a radio group", () => {
    expect(filterGroupValues(KIND, { kind: ["hats", "tools"] })).toEqual(["tools"]);
    expect(filterGroupValues(RATING, { rating: ["3", "4"] })).toEqual(["4"]);
  });

  it("is empty for nothing chosen, a range group, or a range where a list should be", () => {
    expect(filterGroupValues(KIND, {})).toEqual([]);
    expect(filterGroupValues(KIND, undefined)).toEqual([]);
    expect(filterGroupValues(PRICE, { price: [10, 20] })).toEqual([]);
    expect(filterGroupValues(KIND, { kind: [1, 2] })).toEqual([]);
  });
});

describe("filterRange", () => {
  it("is the whole range when nothing is chosen", () => {
    expect(filterRange(PRICE, {})).toEqual([0, 80]);
    expect(filterRange(PRICE, undefined)).toEqual([0, 80]);
    expect(filterRange(PRICE, { price: ["a", "b"] })).toEqual([0, 80]);
  });

  it("holds the ends inside the group's, in order", () => {
    expect(filterRange(PRICE, { price: [10, 40] })).toEqual([10, 40]);
    expect(filterRange(PRICE, { price: [40, 10] })).toEqual([10, 40]);
    expect(filterRange(PRICE, { price: [-5, 200] })).toEqual([0, 80]);
  });

  it("reads a group whose min and max are the wrong way round", () => {
    expect(filterRange({ ...PRICE, min: 80, max: 0 }, {})).toEqual([0, 80]);
  });
});

describe("toggleFilterValue", () => {
  it("ticks and unticks a checkbox, keeping the options' order", () => {
    const one = toggleFilterValue({}, KIND, "seeds");
    expect(one).toEqual({ kind: ["seeds"] });
    const two = toggleFilterValue(one, KIND, "planters");
    expect(two).toEqual({ kind: ["planters", "seeds"] });
    expect(toggleFilterValue(two, KIND, "seeds")).toEqual({ kind: ["planters"] });
  });

  it("drops the group when its last option is unticked", () => {
    const value = { kind: ["tools"], rating: ["4"] };
    expect(toggleFilterValue(value, KIND, "tools")).toEqual({ rating: ["4"] });
  });

  it("makes a radio option the only one", () => {
    expect(toggleFilterValue({ rating: ["4"] }, RATING, "3", true)).toEqual({ rating: ["3"] });
    expect(toggleFilterValue({ rating: ["4"] }, RATING, "4", false)).toEqual({});
  });

  it("goes the way `on` says, and returns the same value when already there", () => {
    const value = { kind: ["tools"] };
    expect(toggleFilterValue(value, KIND, "tools", true)).toBe(value);
    expect(toggleFilterValue(value, KIND, "seeds", false)).toBe(value);
    expect(toggleFilterValue(value, KIND, "seeds", true)).toEqual({ kind: ["tools", "seeds"] });
  });

  it("changes nothing for an option the group lacks, or a range group", () => {
    const value = { kind: ["tools"] };
    expect(toggleFilterValue(value, KIND, "hats")).toBe(value);
    expect(toggleFilterValue(value, PRICE, "10")).toBe(value);
  });

  it("never changes the value it was given", () => {
    const value: BlockFiltersValueData = { kind: ["tools"] };
    toggleFilterValue(value, KIND, "seeds");
    toggleFilterValue(value, KIND, "tools");
    expect(value).toEqual({ kind: ["tools"] });
  });

  it("cleans a value that held something the group doesn't offer", () => {
    expect(toggleFilterValue({ kind: ["hats"] }, KIND, "tools")).toEqual({ kind: ["tools"] });
  });
});

describe("setFilterRange and setFilterRangeEnd", () => {
  it("sets the two ends, held and ordered", () => {
    expect(setFilterRange({}, PRICE, [10, 40])).toEqual({ price: [10, 40] });
    expect(setFilterRange({}, PRICE, [40, 10])).toEqual({ price: [10, 40] });
    expect(setFilterRange({}, PRICE, [-10, 40])).toEqual({ price: [0, 40] });
  });

  it("treats the whole range as nothing chosen", () => {
    expect(setFilterRange({ price: [10, 40], kind: ["tools"] }, PRICE, [0, 80])).toEqual({
      kind: ["tools"],
    });
    const empty = {};
    expect(setFilterRange(empty, PRICE, [0, 80])).toBe(empty);
  });

  it("returns the same value when the ends haven't moved", () => {
    const value: BlockFiltersValueData = { price: [10, 40] };
    expect(setFilterRange(value, PRICE, [10, 40])).toBe(value);
  });

  it("moves one end, which stops at the other", () => {
    const value: BlockFiltersValueData = { price: [10, 40] };
    expect(setFilterRangeEnd(value, PRICE, "low", 20)).toEqual({ price: [20, 40] });
    expect(setFilterRangeEnd(value, PRICE, "low", 60)).toEqual({ price: [40, 40] });
    expect(setFilterRangeEnd(value, PRICE, "high", 5)).toEqual({ price: [10, 10] });
    expect(setFilterRangeEnd(value, PRICE, "high", 80)).toEqual({ price: [10, 80] });
    expect(setFilterRangeEnd({}, PRICE, "high", 50)).toEqual({ price: [0, 50] });
    expect(value).toEqual({ price: [10, 40] });
  });
});

describe("clearFilters", () => {
  it("leaves nothing chosen", () => {
    expect(clearFilters()).toEqual({});
  });
});

describe("the label helpers", () => {
  it("puts a number in a range's words", () => {
    expect(filterValueLabel("£{value}", 40)).toBe("£40");
    expect(filterValueLabel(undefined, 40)).toBe("40");
    expect(filterValueLabel("{value} kg", 2.5)).toBe("2.5 kg");
  });

  it("shows an option's count after its label, zero included", () => {
    expect(filterOptionLabel({ label: "Planters", count: 12 })).toBe("Planters (12)");
    expect(filterOptionLabel({ label: "Seeds", count: 0 })).toBe("Seeds (0)");
    expect(filterOptionLabel({ label: "Tools" })).toBe("Tools");
  });

  it("says the count, and names a chip's remove button", () => {
    expect(activeFilterCountLabel("Active filters: {count}", 3)).toBe("Active filters: 3");
    expect(removeFilterLabel("Remove filter: {label}", "Seeds")).toBe("Remove filter: Seeds");
  });
});

describe("activeFilters", () => {
  it("is empty with nothing chosen", () => {
    expect(activeFilters(GROUPS, {})).toEqual([]);
    expect(activeFilters(GROUPS, undefined)).toEqual([]);
    expect(activeFilterCount(GROUPS, null)).toBe(0);
  });

  it("gives a chip per ticked option and narrowed range, in the groups' order", () => {
    const value: BlockFiltersValueData = {
      price: [10, 40],
      rating: ["3"],
      kind: ["seeds", "planters"],
    };
    expect(activeFilters(GROUPS, value)).toEqual([
      { group: "kind", value: "planters", label: "Planters" },
      { group: "kind", value: "seeds", label: "Seeds" },
      { group: "rating", value: "3", label: "3 stars and up" },
      { group: "price", value: FILTER_RANGE, label: "£10 – £40" },
    ]);
    expect(activeFilterCount(GROUPS, value)).toBe(4);
  });

  it("gives no chip for a group it doesn't have, an option not offered, or a whole range", () => {
    expect(activeFilters(GROUPS, { colour: ["red"], kind: ["hats"], price: [0, 80] })).toEqual([]);
  });

  it("keys each chip by its group and value", () => {
    expect(activeFilterKey({ group: "kind", value: "seeds" })).toBe("kind:seeds");
    expect(activeFilterKey({ group: "price", value: FILTER_RANGE })).toBe("price:range");
  });
});

describe("removeActiveFilter", () => {
  const value: BlockFiltersValueData = {
    kind: ["planters", "seeds"],
    rating: ["4"],
    price: [10, 40],
  };

  it("unticks an option", () => {
    expect(removeActiveFilter(value, GROUPS, { group: "kind", value: "seeds" })).toEqual({
      kind: ["planters"],
      rating: ["4"],
      price: [10, 40],
    });
    expect(removeActiveFilter(value, GROUPS, { group: "rating", value: "4" })).toEqual({
      kind: ["planters", "seeds"],
      price: [10, 40],
    });
  });

  it("puts a range back to the whole", () => {
    expect(removeActiveFilter(value, GROUPS, { group: "price", value: FILTER_RANGE })).toEqual({
      kind: ["planters", "seeds"],
      rating: ["4"],
    });
  });

  it("changes nothing for a chip it has no group for", () => {
    expect(removeActiveFilter(value, GROUPS, { group: "colour", value: "red" })).toBe(value);
    expect(removeActiveFilter({}, GROUPS, { group: "price", value: FILTER_RANGE })).toEqual({});
  });

  it("removes every chip activeFilters gives, one by one, down to nothing", () => {
    let left = value;
    for (const chip of activeFilters(GROUPS, value)) left = removeActiveFilter(left, GROUPS, chip);
    expect(left).toEqual({});
  });
});

describe("activeFilterFocusIndex", () => {
  it("is the chip that took the removed one's place, or the last", () => {
    expect(activeFilterFocusIndex(3, 0)).toBe(0);
    expect(activeFilterFocusIndex(3, 1)).toBe(1);
    expect(activeFilterFocusIndex(3, 3)).toBe(2);
  });

  it("is -1 when none are left", () => {
    expect(activeFilterFocusIndex(0, 0)).toBe(-1);
  });
});
