import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { contrast, parseColor } from "../src/scan/color.js";
import { run } from "../src/scan/cli.js";
import { buildTheme, formatTheme, type ThemeInput } from "../src/scan/theme.js";
import { project } from "./helpers.js";

const input = (over: Partial<ThemeInput> = {}): ThemeInput => ({ brand: "#7a4a21", type: [16, 1.25], radius: 8, space: 4, level: "aa", ...over });
const ratio = (a: string, b: string): number => contrast(parseColor(a)!, parseColor(b)!);

describe("theme", () => {
  it("clears every ratio in both modes, whatever the brand", () => {
    const failed: string[] = [];
    for (let h = 0; h < 360; h += 30)
      for (const l of [0.15, 0.4, 0.65, 0.95])
        for (const c of [0, 0.2])
          for (const neutral of [undefined, "#f4ecd8", "#0b1020"]) {
            const theme = buildTheme(input({ brand: `oklch(${l} ${c} ${h})`, neutral }));
            for (const check of theme.checks) if (Math.min(check.light, check.dark) < check.needs) failed.push(`${l} ${c} ${h} ${neutral}: ${check.pair}`);
          }
    expect(failed).toEqual([]);
  });
  it("reports what's true: the ratios are of the hex it prints", () => {
    const { colors } = buildTheme(input());
    for (const mode of ["light", "dark"] as const) {
      const p = colors[mode];
      for (const bed of ["background", "surface", "surface-raised", "surface-sunken"]) {
        expect(ratio(p.text!, p[bed]!)).toBeGreaterThanOrEqual(7);
        expect(ratio(p["text-muted"]!, p[bed]!)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(p["border-strong"]!, p[bed]!)).toBeGreaterThanOrEqual(3);
      }
      for (const fill of ["primary", "danger", "warning", "success", "info"]) for (const state of ["", "-hover", "-active"]) expect(ratio(p[`on-${fill}`]!, p[fill + state]!)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("uses the brand and page colours exactly as given", () => {
    const { colors } = buildTheme(input({ neutral: "#f3ede2" }));
    expect(colors.light).toMatchObject({ primary: "#7a4a21", background: "#f3ede2" });
  });
  it("warns about a pale brand and a brand that looks like danger", () => {
    expect(buildTheme(input({ brand: "#c8ff4d" })).notes.join()).toMatch(/pale/);
    expect(buildTheme(input({ brand: "#d32f2f" })).notes.join()).toMatch(/danger/);
  });
  it("says so when AAA can't be reached with the brand given", () => {
    expect(buildTheme(input({ level: "aaa" })).notes).toEqual(buildTheme(input({ level: "aaa" })).notes);
    expect(buildTheme(input({ brand: "#808080", level: "aaa" })).notes.join()).toMatch(/can't carry AAA/);
    const dark = buildTheme(input({ brand: "#123a6b", level: "aaa" }));
    expect(dark.checks.filter((c) => c.light < c.needs)).toEqual([]);
  });
  it("defines the same names in both modes, in each format", () => {
    const theme = buildTheme(input());
    expect(Object.keys(theme.colors.light)).toEqual(Object.keys(theme.colors.dark));
    expect(formatTheme(theme, input(), "shadcn")).toMatch(/:root \{[^}]*--primary: #7a4a21[\s\S]*\.dark \{[^}]*--primary:/);
    const tailwind = formatTheme(theme, input({ body: "Public Sans" }), "tailwind");
    const defined = new Set([...tailwind.matchAll(/^\s*(--t-[\w-]+):/gm)].map((m) => m[1]));
    for (const [, name] of tailwind.matchAll(/var\((--t-[\w-]+)\)/g)) expect(defined, name).toContain(name);
    expect(() => JSON.parse(formatTheme(theme, input(), "json"))).not.toThrow();
  });
});

describe("theme command", () => {
  const go = async (cwd: string, ...args: string[]): Promise<[number, string]> => {
    let out = "";
    return [await run(["theme", ...args, "--cwd", cwd], (t) => (out += t)), out];
  };
  it("follows the project's own format, and never overwrites a file", async () => {
    const plain = project({ "package.json": {} });
    expect((await go(plain, "--brand", "#7a4a21", "--out", "src/theme.css"))[0]).toBe(0);
    expect(readFileSync(join(plain, "src/theme.css"), "utf8")).toContain("--color-primary: #7a4a21");
    expect((await go(plain, "--brand", "#000", "--out", "src/theme.css"))[0]).toBe(2);
    expect(readFileSync(join(plain, "src/theme.css"), "utf8")).toContain("--color-primary: #7a4a21");
    const tailwind = project({ "package.json": { devDependencies: { tailwindcss: "^4" } }, "app.css": '@import "tailwindcss";' });
    expect((await go(tailwind, "--brand", "#7a4a21"))[1]).toContain("@theme inline");
  });
  it("rejects what it can't use, without writing", async () => {
    const cwd = project({ "package.json": {} });
    for (const bad of [[], ["--brand", "teal-ish"], ["--brand", "#000", "--radius", "x"], ["--brand", "#000", "--format", "scss"]]) expect((await go(cwd, ...bad, "--out", "t.css"))[0]).toBe(2);
    expect(existsSync(join(cwd, "t.css"))).toBe(false);
  });
});
