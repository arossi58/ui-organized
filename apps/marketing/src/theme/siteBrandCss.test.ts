import { describe, expect, it } from "vitest";
import { modeOverrideSelector } from "@ui-organized/tokens";
import { getCoreFamily, resolveSemanticColors } from "@ui-organized/utils";
import { BRAND_OPTIONS, DEFAULT_BRAND } from "./brandOptions";
import { BRAND_TOKEN_KEYS, NEUTRAL_FAMILY, siteBrandCss, siteBrandVars } from "./siteBrandCss";

/** `selector → { --name: value }` for each block of the sheet. */
function blocks(css: string): Map<string, Record<string, string>> {
  const out = new Map<string, Record<string, string>>();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls = Object.fromEntries(
      [...m[2]!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1]!, d[2]!.trim()]),
    );
    out.set(m[1]!.trim(), decls);
  }
  return out;
}

const other = BRAND_OPTIONS.find((o) => o.name !== DEFAULT_BRAND)!;

describe("siteBrandCss", () => {
  it("writes one block per mode, under the override selector", () => {
    const parsed = blocks(siteBrandCss(DEFAULT_BRAND));
    expect([...parsed.keys()]).toEqual([
      modeOverrideSelector("light"),
      modeOverrideSelector("dark"),
    ]);
  });

  it("reaches inverse sections on a page of the other mode", () => {
    const css = siteBrandCss(DEFAULT_BRAND);
    expect(css).toContain(':root[data-theme="dark"] [data-tone="inverse"]');
    expect(css).toContain(':root[data-theme="light"] [data-tone="inverse"]');
  });

  it("carries each mode's resolved brand tokens", () => {
    for (const mode of ["light", "dark"] as const) {
      const resolved = resolveSemanticColors(mode, {
        brandRamp: getCoreFamily(other.name),
        neutralRamp: getCoreFamily(NEUTRAL_FAMILY),
        brandShade: other.shade,
      });
      const vars = blocks(siteBrandCss(other.name)).get(modeOverrideSelector(mode))!;
      for (const key of BRAND_TOKEN_KEYS) expect(vars[key], `${mode} ${key}`).toBe(resolved[key]);
      expect(vars["--site-orange"]).toBe(resolved["--color-interactive-primary-default"]);
    }
  });

  it("overrides the brand only, leaving the translucent surfaces to the shipped cascade", () => {
    const keys = Object.keys(siteBrandVars(DEFAULT_BRAND, "light"));
    expect(
      keys.filter((k) => !k.startsWith("--color-interactive-") && !k.startsWith("--color-chart-")),
    ).toEqual(["--brand", "--site-orange"]);
    expect(keys).not.toContain("--color-interactive-ui-default");
  });

  it("differs per brand and per mode", () => {
    expect(siteBrandCss(other.name)).not.toBe(siteBrandCss(DEFAULT_BRAND));
    const parsed = blocks(siteBrandCss(DEFAULT_BRAND));
    expect(parsed.get(modeOverrideSelector("light"))).not.toEqual(
      parsed.get(modeOverrideSelector("dark")),
    );
  });

  it("falls back to the default brand for an unknown name", () => {
    expect(siteBrandCss("not-a-brand")).toBe(siteBrandCss(DEFAULT_BRAND));
  });
});
