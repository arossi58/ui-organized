import { describe, it, expect } from "vitest";
import { resolveIconSvgProps } from "./resolve.js";
import type { IconSet } from "./registry.js";

const set = (svgProps: IconSet<unknown>["svgProps"]): IconSet<unknown> =>
  ({ library: "tabler", outline: {}, svgProps }) as unknown as IconSet<unknown>;

describe("resolveIconSvgProps", () => {
  it("maps size and stroke through the set's adapter", () => {
    const tabler = set((size, stroke) => ({ size, ...(stroke !== undefined ? { stroke } : {}) }));
    expect(resolveIconSvgProps(tabler, 20, 1.5)).toEqual({
      size: 20,
      stroke: 1.5,
      "aria-hidden": "true",
    });
  });

  it("gives a component with no set the Lucide-shaped props", () => {
    expect(resolveIconSvgProps(undefined, 16, 2)).toEqual({
      size: 16,
      strokeWidth: 2,
      "aria-hidden": "true",
    });
    // A solid icon has no stroke, so the key is absent rather than undefined.
    expect(resolveIconSvgProps(undefined, 16, undefined)).toEqual({
      size: 16,
      "aria-hidden": "true",
    });
  });

  /**
   * The icon's host carries its semantics, so the SVG inside is always hidden,
   * including when an adapter, like the @ng-icons ones, does not hide it.
   */
  it("always hides the svg, over whatever the adapter says", () => {
    const loud = set(() => ({ width: 24, "aria-hidden": "false" }));
    expect(resolveIconSvgProps(loud, 24, 2)["aria-hidden"]).toBe("true");
  });
});
