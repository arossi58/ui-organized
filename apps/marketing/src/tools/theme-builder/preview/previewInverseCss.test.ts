import { describe, expect, it } from "vitest";
import { useBuilderStore } from "../state/themeState";
import { computeColorVars } from "../utils/semanticMapping";
import { PREVIEW_ID, previewInverseCss, type PreviewInverseParams } from "./previewInverseCss";

const params = (mode: "light" | "dark"): PreviewInverseParams => {
  const s = useBuilderStore.getState();
  return { brandRamp: s.brandRamp, neutralRamp: s.neutralRamp, brandShade: s.brandShade, mode };
};

/** `selector → { name: value }` for each rule, in order. */
function rules(css: string): [string, Record<string, string>][] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [
    m[1]!.trim(),
    Object.fromEntries(
      [...m[2]!.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1]!, d[2]!.trim()]),
    ),
  ]);
}

const colors = (mode: "light" | "dark") => {
  const p = params(mode);
  return computeColorVars(p.brandRamp, p.neutralRamp, p.brandShade, mode);
};

describe("previewInverseCss", () => {
  it("scopes every rule to the preview by id", () => {
    for (const [selector] of rules(previewInverseCss(params("light")))) {
      expect(selector.startsWith(`#${PREVIEW_ID} `)).toBe(true);
    }
  });

  it("gives inverse sections the other preview mode's built colours", () => {
    for (const [mode, other] of [
      ["light", "dark"],
      ["dark", "light"],
    ] as const) {
      const inverse = rules(previewInverseCss(params(mode))).find(([s]) =>
        s.endsWith('[data-tone="inverse"]'),
      )!;
      const { "color-scheme": scheme, ...vars } = inverse[1];
      expect(scheme, mode).toBe(other);
      expect(vars, mode).toEqual(colors(other));
    }
  });

  it("gives data-theme islands their own mode, whatever the preview mode", () => {
    for (const mode of ["light", "dark"] as const) {
      const parsed = new Map(rules(previewInverseCss(params(mode))));
      for (const island of ["light", "dark"] as const) {
        const { "color-scheme": scheme, ...vars } = parsed.get(
          `#${PREVIEW_ID} [data-theme="${island}"]`,
        )!;
        expect(scheme).toBe(island);
        expect(vars).toEqual(colors(island));
      }
    }
  });

  it("puts the inverse rule last, so it wins over an island on the same element", () => {
    const all = rules(previewInverseCss(params("light")));
    expect(all.at(-1)![0]).toBe(`#${PREVIEW_ID} [data-tone="inverse"]`);
  });

  it("follows the built brand, not the shipped one", () => {
    const initial = useBuilderStore.getState();
    try {
      const before = previewInverseCss(params("light"));
      initial.setBrandColor("#0f8f87");
      expect(previewInverseCss(params("light"))).not.toBe(before);
    } finally {
      useBuilderStore.setState(initial, true);
    }
  });
});
