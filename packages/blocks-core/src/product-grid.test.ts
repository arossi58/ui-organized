import { describe, expect, it } from "vitest";
import {
  blockProductGridStyles,
  productGridCardLayout,
  productGridCardLevel,
  productGridColumns,
} from "./product-grid.js";
import * as core from "./index.js";

describe("ProductGrid", () => {
  it("defaults to a grid", () => {
    expect(blockProductGridStyles()).toBe("block-product-grid block-product-grid--grid");
    expect(blockProductGridStyles({ variant: "list" })).toBe(
      "block-product-grid block-product-grid--list",
    );
  });

  it("shows three columns unless told otherwise", () => {
    expect(productGridColumns()).toBe(3);
    expect(productGridColumns(2)).toBe(2);
    expect(productGridColumns(4)).toBe(4);
  });

  it("draws a list's cards as rows, and a grid's stacked", () => {
    expect(productGridCardLayout()).toBe("stacked");
    expect(productGridCardLayout("grid")).toBe("stacked");
    expect(productGridCardLayout("list")).toBe("row");
  });

  it("sets product titles one level below the section's title, or at its level without one", () => {
    expect(productGridCardLevel(2, true)).toBe(3);
    expect(productGridCardLevel(1, true)).toBe(2);
    expect(productGridCardLevel(6, true)).toBe(6);
    expect(productGridCardLevel(2, false)).toBe(2);
    expect(productGridCardLevel(4, false)).toBe(4);
  });

  it("exports its recipe and its logic from the index", () => {
    expect(core.blockProductGridStyles).toBe(blockProductGridStyles);
    expect(core.productGridColumns).toBe(productGridColumns);
    expect(core.productGridCardLayout).toBe(productGridCardLayout);
    expect(core.productGridCardLevel).toBe(productGridCardLevel);
  });
});
