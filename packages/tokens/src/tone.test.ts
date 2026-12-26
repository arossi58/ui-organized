import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  INVERSE_TONE,
  inverseToneBlock,
  inverseToneSelector,
  modeOverrideSelector,
  oppositeMode,
} from "./tone.js";

/** `selector → { --name: value }` for every top-level block of a stylesheet. */
function blocks(css: string): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1]!.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const decls = new Map<string, string>();
    for (const d of m[2]!.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)) decls.set(d[1]!, d[2]!.trim());
    out.set(selector, decls);
  }
  return out;
}

describe("tone selectors", () => {
  it("names the attribute every inverse rule targets", () => {
    expect(INVERSE_TONE).toBe('[data-tone="inverse"]');
  });

  it("pairs each mode with its opposite", () => {
    expect(oppositeMode("light")).toBe("dark");
    expect(oppositeMode("dark")).toBe("light");
  });

  it("matches inverse sections on a page of the other mode, at (0,1,0)", () => {
    expect(inverseToneSelector("dark")).toBe(
      ':where(:root[data-theme="light"]) [data-tone="inverse"]',
    );
    expect(inverseToneSelector("light")).toBe(
      ':where(:root[data-theme="dark"]) [data-tone="inverse"]',
    );
  });

  it("can also match a page whose <html> has no data-theme", () => {
    expect(inverseToneSelector("light", { unthemedRoot: true })).toBe(
      ':where(:root[data-theme="dark"], :root:not([data-theme])) [data-tone="inverse"]',
    );
  });

  it("gives an override sheet the page, its islands and the other page's inverse sections", () => {
    expect(modeOverrideSelector("light")).toBe(
      ':root[data-theme="light"], :root [data-theme="light"], :root[data-theme="dark"] [data-tone="inverse"]',
    );
  });

  it("writes color-scheme first, then the mode's declarations", () => {
    expect(inverseToneBlock("dark", ["--a: 1;", "  --b: 2;"])).toBe(
      ':where(:root[data-theme="light"]) [data-tone="inverse"] {\n' +
        "  color-scheme: dark;\n  --a: 1;\n  --b: 2;\n}",
    );
  });
});

describe("variables.css", () => {
  const css = readFileSync(new URL("../output/variables.css", import.meta.url), "utf8");
  const parsed = blocks(css);
  const dark = parsed.get('[data-theme="dark"]')!;
  const light = parsed.get('[data-theme="light"]')!;
  const inverseDark = parsed.get(inverseToneSelector("dark"));
  const inverseLight = parsed.get(inverseToneSelector("light", { unthemedRoot: true }));

  it("has an inverse block per mode", () => {
    expect(inverseDark).toBeDefined();
    expect(inverseLight).toBeDefined();
  });

  it("repeats each mode block exactly, color-scheme included", () => {
    expect(inverseDark!.get("color-scheme")).toBe("dark");
    expect(inverseLight!.get("color-scheme")).toBe("light");
    expect(inverseDark).toEqual(dark);
    expect(inverseLight).toEqual(light);
  });

  // Without it, scrollbars, form controls, autofill and native date pickers
  // stay light on a dark page (#235).
  it("gives each mode block, and the bare dark :root, its color-scheme", () => {
    expect(dark.get("color-scheme")).toBe("dark");
    expect(light.get("color-scheme")).toBe("light");
    const root = css.indexOf("\n:root {\n  color-scheme: dark;\n}");
    expect(root).toBeGreaterThan(-1);
    // Ahead of the mode blocks, which tie with it and must win on order.
    expect(root).toBeLessThan(css.indexOf('\n[data-theme="light"] {'));
  });

  it("puts the inverse blocks after the mode blocks, so they win on order at equal weight", () => {
    const at = (s: string) => css.indexOf(`\n${s} {`);
    expect(at(inverseToneSelector("dark"))).toBeGreaterThan(at('[data-theme="light"]'));
    expect(at(inverseToneSelector("dark"))).toBeGreaterThan(at('[data-theme="dark"]'));
  });

  it("leaves the mode blocks' own selectors alone, for the tools that look them up", () => {
    expect(css).toContain('\n[data-theme="dark"] {');
    expect(css).toContain('\n[data-theme="light"] {');
  });
});
