import { describe, expect, it } from "vitest";
import type { BlockPortfolioItemData } from "./content.js";
import * as core from "./index.js";
import {
  blockPortfolioListStyles,
  blockPortfolioStyles,
  filterPortfolio,
  portfolioKey,
} from "./portfolio.js";

const image = { src: "a.jpg", alt: "" };

const ITEMS: BlockPortfolioItemData[] = [
  { title: "Harbour", href: "/work/harbour", image, categories: ["brand", "web"] },
  { id: "atlas", title: "Atlas", image, categories: ["web"] },
  { title: "Field notes", image },
];

const titles = (items: { title: string }[]) => items.map((item) => item.title);

describe("Portfolio", () => {
  it("defaults to a landscape grid, with the heading at the start", () => {
    expect(blockPortfolioStyles()).toBe(
      "block-portfolio block-portfolio--grid block-portfolio--align-start block-portfolio--aspect-landscape",
    );
    expect(
      blockPortfolioStyles({ variant: "masonry", align: "center", aspectRatio: "square" }),
    ).toBe(
      "block-portfolio block-portfolio--masonry block-portfolio--align-center block-portfolio--aspect-square",
    );
  });

  it("sets its list in three columns unless told two", () => {
    expect(blockPortfolioListStyles()).toBe(
      "block-portfolio__list block-portfolio__list--grid block-portfolio__list--cols-3",
    );
    expect(blockPortfolioListStyles({ variant: "masonry", columns: 2 })).toBe(
      "block-portfolio__list block-portfolio__list--masonry block-portfolio__list--cols-2",
    );
  });

  it("keys a project by its id, its href, its title, then its place", () => {
    expect(ITEMS.map((item, index) => portfolioKey(item, index))).toEqual([
      "/work/harbour",
      "atlas",
      "Field notes",
    ]);
    expect(portfolioKey({ title: { markup: true } }, 2)).toBe("2");
  });

  it("keeps every project for no category", () => {
    expect(filterPortfolio(ITEMS, null)).toEqual(ITEMS);
    expect(filterPortfolio(ITEMS)).toEqual(ITEMS);
    // A copy: the caller's list is never handed back to be changed.
    expect(filterPortfolio(ITEMS, null)).not.toBe(ITEMS);
  });

  it("keeps the projects in a category, in their own order", () => {
    expect(titles(filterPortfolio(ITEMS, "web"))).toEqual(["Harbour", "Atlas"]);
    expect(titles(filterPortfolio(ITEMS, "brand"))).toEqual(["Harbour"]);
    expect(filterPortfolio(ITEMS, "print")).toEqual([]);
    expect(filterPortfolio(ITEMS, "web")[1]).toBe(ITEMS[1]);
  });

  it("is exported from the package", () => {
    expect(core.filterPortfolio).toBe(filterPortfolio);
    expect(core.portfolioKey).toBe(portfolioKey);
    expect(core.blockPortfolioStyles).toBe(blockPortfolioStyles);
  });
});
