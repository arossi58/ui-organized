import { describe, expect, it } from "vitest";
import {
  FILTER_ALL,
  filterCountLabel,
  filterTabId,
  filterTabValue,
  normalizeFilterText,
  resolveFilterId,
} from "./filter.js";
import * as core from "./index.js";

// An id may hold anything, a space included.
const ENTRIES = [
  { id: "news", label: "News" },
  { id: "how to", label: "How to" },
  { id: "notes", label: "Notes" },
];

describe("the package", () => {
  it("exports the filter's logic", () => {
    expect(core.FILTER_ALL).toBe(FILTER_ALL);
    expect(core.resolveFilterId).toBe(resolveFilterId);
    expect(core.filterTabValue).toBe(filterTabValue);
    expect(core.filterTabId).toBe(filterTabId);
    expect(core.filterCountLabel).toBe(filterCountLabel);
    expect(core.normalizeFilterText).toBe(normalizeFilterText);
  });
});

describe("resolveFilterId", () => {
  it("keeps an id the filter lists", () => {
    expect(resolveFilterId(ENTRIES, "how to")).toBe("how to");
  });

  it("falls back to everything for none, or one the filter lacks", () => {
    expect(resolveFilterId(ENTRIES, null)).toBeNull();
    expect(resolveFilterId(ENTRIES, undefined)).toBeNull();
    expect(resolveFilterId(ENTRIES, "missing")).toBeNull();
    expect(resolveFilterId([], "news")).toBeNull();
  });
});

describe("filterTabValue", () => {
  it("is an entry's position, as a string", () => {
    expect(filterTabValue(ENTRIES, "news")).toBe("0");
    expect(filterTabValue(ENTRIES, "notes")).toBe("2");
  });

  it("is `all` for none, or an id the filter lacks", () => {
    expect(FILTER_ALL).toBe("all");
    expect(filterTabValue(ENTRIES, null)).toBe("all");
    expect(filterTabValue(ENTRIES, undefined)).toBe("all");
    expect(filterTabValue(ENTRIES, "missing")).toBe("all");
  });
});

describe("filterTabId", () => {
  it("is the id of the entry at that position", () => {
    expect(filterTabId(ENTRIES, "1")).toBe("how to");
    // Tabs hands back a number when it was given one.
    expect(filterTabId(ENTRIES, 2)).toBe("notes");
  });

  it("is null for `all`, or a value that is no entry's position", () => {
    expect(filterTabId(ENTRIES, FILTER_ALL)).toBeNull();
    expect(filterTabId(ENTRIES, "7")).toBeNull();
    expect(filterTabId(ENTRIES, "-1")).toBeNull();
    expect(filterTabId(ENTRIES, "1.5")).toBeNull();
    expect(filterTabId(ENTRIES, "")).toBeNull();
  });

  it("reverses filterTabValue", () => {
    for (const { id } of ENTRIES) {
      expect(filterTabId(ENTRIES, filterTabValue(ENTRIES, id))).toBe(id);
    }
    expect(filterTabId(ENTRIES, filterTabValue(ENTRIES, null))).toBeNull();
  });
});

describe("filterCountLabel", () => {
  it("puts the count wherever the template asks for it", () => {
    expect(filterCountLabel("Results: {count}", 3)).toBe("Results: 3");
    expect(filterCountLabel("{count} of {count}", 0)).toBe("0 of 0");
    expect(filterCountLabel("Updated", 5)).toBe("Updated");
  });
});

describe("normalizeFilterText", () => {
  it("lowers the case, drops accents and folds white space", () => {
    expect(normalizeFilterText("  Über\tCafé  Crème ")).toBe("uber cafe creme");
  });
});
