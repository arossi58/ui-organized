/**
 * The brand palette is a remap in chart.css, so its colours are read off the
 * stylesheet: which token each slot ends up painted with.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHART_SLOTS } from "./series.js";

const css = readFileSync("src/styles/chart.css", "utf8");
const block = (selector: string) => {
  const at = css.indexOf(`${selector} {`);
  expect(at).toBeGreaterThan(-1);
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return new Map(
    [...body.matchAll(/(--[\w-]+):\s*var\((--[\w-]+)\)/g)].map((m) => [m[1]!, m[2]!] as const),
  );
};

describe("the brand palette", () => {
  // The root reads the theme's slots; its children re-point them. A custom
  // property resolves on the element that declares it, so a child's slot 5
  // reaches the theme's slot 2 only through a name the root set.
  const root = block(".chart--palette-brand");
  const children = block(".chart--palette-brand > *");
  /** The theme token a branded chart's slot is painted with. */
  const paint = (slot: number) => {
    const token = children.get(`--color-chart-${slot}`);
    if (!token) return `--color-chart-${slot}`;
    return root.get(token) ?? token;
  };

  it("draws series 1 to 4 in the brand's shades, then the categorical palette from slot 2", () => {
    const slots = Array.from({ length: CHART_SLOTS }, (_, i) => paint(i + 1));
    expect(slots).toEqual([
      "--color-chart-brand-1",
      "--color-chart-brand-2",
      "--color-chart-brand-3",
      "--color-chart-brand-4",
      ...Array.from({ length: 10 }, (_, i) => `--color-chart-${i + 2}`),
    ]);
    // Every series has a colour of its own.
    expect(new Set(slots).size).toBe(CHART_SLOTS);
  });

  it("never re-points a slot on the root, where it would hide the theme's", () => {
    for (const name of root.keys()) expect(name).not.toMatch(/^--color-chart-\d+$/);
  });

  it("takes the sequential scale in the brand's hue", () => {
    for (let i = 1; i <= 7; i++) {
      expect(root.get(`--color-chart-seq-${i}`)).toBe(`--color-chart-brand-seq-${i}`);
    }
  });
});
