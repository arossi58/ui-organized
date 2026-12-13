import { describe, expect, it } from "vitest";
import {
  COLLECTION_HEADER_ALL,
  blockCollectionHeaderStyles,
  collectionCategoryTab,
  collectionTabCategory,
  resolveCollectionCategory,
} from "./collection-header.js";

const CATEGORIES = [
  { id: "news", label: "News" },
  { id: "how to", label: "Guides" },
  { id: "notes", label: "Release notes" },
];

describe("blockCollectionHeaderStyles", () => {
  it("starts at the edge unless told to centre", () => {
    expect(blockCollectionHeaderStyles()).toBe(
      "block-collection-header block-collection-header--align-start",
    );
    expect(blockCollectionHeaderStyles({ align: "center" })).toBe(
      "block-collection-header block-collection-header--align-center",
    );
  });
});

describe("resolveCollectionCategory", () => {
  it("keeps a category the filter lists", () => {
    expect(resolveCollectionCategory(CATEGORIES, "how to")).toBe("how to");
  });

  it("falls back to every category for null, undefined and an unknown id", () => {
    expect(resolveCollectionCategory(CATEGORIES, null)).toBeNull();
    expect(resolveCollectionCategory(CATEGORIES, undefined)).toBeNull();
    expect(resolveCollectionCategory(CATEGORIES, "missing")).toBeNull();
    expect(resolveCollectionCategory([], "news")).toBeNull();
  });
});

describe("collectionCategoryTab", () => {
  it("is the category's position", () => {
    expect(collectionCategoryTab(CATEGORIES, "news")).toBe("0");
    expect(collectionCategoryTab(CATEGORIES, "notes")).toBe("2");
  });

  it('is "all" for no category and for one the filter does not list', () => {
    expect(COLLECTION_HEADER_ALL).toBe("all");
    expect(collectionCategoryTab(CATEGORIES, null)).toBe("all");
    expect(collectionCategoryTab(CATEGORIES, undefined)).toBe("all");
    expect(collectionCategoryTab(CATEGORIES, "missing")).toBe("all");
  });
});

describe("collectionTabCategory", () => {
  it("is the id of the category at that position", () => {
    expect(collectionTabCategory(CATEGORIES, "1")).toBe("how to");
    expect(collectionTabCategory(CATEGORIES, 2)).toBe("notes");
  });

  it('is null for "all" and for anything that is no position', () => {
    expect(collectionTabCategory(CATEGORIES, "all")).toBeNull();
    expect(collectionTabCategory(CATEGORIES, "7")).toBeNull();
    expect(collectionTabCategory(CATEGORIES, "-1")).toBeNull();
    expect(collectionTabCategory(CATEGORIES, "1.5")).toBeNull();
    expect(collectionTabCategory(CATEGORIES, "")).toBeNull();
  });

  it("round-trips every category through its tab", () => {
    for (const { id } of CATEGORIES) {
      expect(collectionTabCategory(CATEGORIES, collectionCategoryTab(CATEGORIES, id))).toBe(id);
    }
    expect(collectionTabCategory(CATEGORIES, collectionCategoryTab(CATEGORIES, null))).toBeNull();
  });
});
