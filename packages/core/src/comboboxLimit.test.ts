import { describe, expect, it } from "vitest";
import { COMBOBOX_LIMIT, limitMatches } from "./comboboxLimit.js";

const options = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }));

describe("limitMatches", () => {
  it("draws every match up to the cap, with no row", () => {
    const all = options(COMBOBOX_LIMIT);
    const { items, more } = limitMatches(all);
    expect(items).toEqual(all);
    expect(more).toBe(false);
  });

  it("draws the first hundred of more, and says there are more", () => {
    const { items, more } = limitMatches(options(150));
    expect(items.map((o) => o.value)).toEqual(options(100).map((o) => o.value));
    expect(more).toBe(true);
  });

  it("keeps a chosen option past the cap, after the capped ones", () => {
    const { items, more } = limitMatches(options(150), 100, ["v140", "v3", "v120"]);
    expect(items).toHaveLength(102);
    // In list order, not in the order they were chosen.
    expect(items.slice(100).map((o) => o.value)).toEqual(["v120", "v140"]);
    expect(more).toBe(true);
  });

  it("has no row once the chosen ones are all that was left out", () => {
    const { items, more } = limitMatches(options(101), 100, ["v100"]);
    expect(items).toHaveLength(101);
    expect(more).toBe(false);
  });

  it("draws everything for Infinity", () => {
    const { items, more } = limitMatches(options(5000), Infinity);
    expect(items).toHaveLength(5000);
    expect(more).toBe(false);
  });

  it("rounds a fractional limit down and never goes below one", () => {
    expect(limitMatches(options(10), 2.9).items).toHaveLength(2);
    expect(limitMatches(options(10), 0).items).toHaveLength(1);
    expect(limitMatches(options(10), -5).items).toHaveLength(1);
    expect(limitMatches(options(150), Number.NaN).items).toHaveLength(COMBOBOX_LIMIT);
  });

  it("returns a copy, never the caller's array", () => {
    const all = options(3);
    expect(limitMatches(all).items).not.toBe(all);
  });
});
