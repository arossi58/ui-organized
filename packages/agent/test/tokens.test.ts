import { describe, expect, it } from "vitest";
import { buildProfile, formatProfile } from "../src/scan/profile.js";
import { nearest, resolveValue, rootConditions, similarNames } from "../src/scan/tokens.js";
import { project, THEME } from "./helpers.js";

const index = (files: Record<string, string | object>) => buildProfile(project(files)).tokens;

describe("rootConditions", () => {
  it.each([
    [[":root"], [[]]],
    [['[data-theme="dark"]'], [["data-theme=dark"]]],
    [[":root[data-brand=acme][data-theme='light']"], [["data-brand=acme", "data-theme=light"]]],
    [["html.dark, .dark"], [[".dark"], [".dark"]]],
    [["@media (prefers-color-scheme: dark)", ":root"], [["system=dark"]]],
    [["@layer base", ":root"], [[]]],
    [["@theme inline"], [[]]],
    [[".card"], null],
    [[".dark .card"], null],
    [["@media (min-width: 40rem)", ":root"], null],
  ])("%j", (scope, expected) => expect(rootConditions(scope)).toEqual(expected));
});

describe("modes", () => {
  it("resolves a token through aliases in each mode", () => {
    const tokens = index({ "theme.css": ":root { --a: #fff; --text: var(--a) } [data-theme=dark] { --a: #000 }" });
    expect(tokens.modes.map((m) => [m.name, resolveValue(tokens, "var(--text)", m.active)])).toEqual([["default", "#fff"], ["dark", "#000"]]);
  });
  it("crosses independent switches", () => {
    const tokens = index({
      "theme.css": `[data-theme=light]{--bg:#fff} [data-theme=dark]{--bg:#000} [data-brand=a]{--accent:#00f} [data-brand=b]{--accent:#f00}`,
    });
    expect(tokens.modes.map((m) => m.name)).toEqual(["light + brand=a", "light + brand=b", "dark + brand=a", "dark + brand=b"]);
  });
  it("lets a combined selector win over a single one", () => {
    const tokens = index({ "theme.css": `[data-theme=dark][data-brand=b]{--x:#111} [data-theme=dark]{--x:#222} [data-theme=light]{--x:#333} [data-brand=a]{--y:#444} [data-brand=b]{--y:#555}` });
    const mode = tokens.modes.find((m) => m.name === "dark + brand=b" || m.name === "brand=b + dark")!;
    expect(resolveValue(tokens, "var(--x)", mode.active)).toBe("#111");
  });
  it("ignores an inverse scope, which isn't a theme", () => {
    expect(index({ "theme.css": `:root{--x:#fff} [data-tone=inverse]{--x:#000}` }).modes).toHaveLength(1);
  });
  it("splits light-dark()", () => {
    const tokens = index({ "theme.css": ":root { --bg: light-dark(#fff, rgb(0, 0, 0)) }" });
    expect(tokens.modes.map((m) => resolveValue(tokens, "var(--bg)", m.active))).toEqual(["#fff", "rgb(0, 0, 0)"]);
  });
  it("survives a cycle", () => {
    const tokens = index({ "theme.css": ":root { --a: var(--b); --b: var(--a) }" });
    expect(resolveValue(tokens, "var(--a)", new Set())).toBeUndefined();
  });
});

describe("suggestions", () => {
  const tokens = () => index({ "theme.css": THEME });
  it("prefers a token named for the job over a primitive with the same value", () => {
    expect(nearest(tokens(), "#111111", "text", 1)[0]).toMatchObject({ name: "--color-content-primary", exact: true });
  });
  it("never offers a surface for text, even at the exact value", () => {
    const names = nearest(index({ "theme.css": ":root{--surface:#1a1a1a;--text-strong:#fff;--text-soft:#ccc} [data-theme=light]{--surface:#fff;--text-strong:#030303;--text-soft:#353535}" }), "#1a1a1a", "text").map((m) => [m.name, m.exact]);
    expect(names).toEqual([["--text-soft", false], ["--text-strong", false]]);
  });
  it("doesn't reach for a status colour when a plain one is near", () => {
    const tokens = index({ "theme.css": ":root{--text-error:#2a1a1a;--text-muted:#353535;--text-danger-strong:#cc0000}" });
    expect(nearest(tokens, "#1a1a1a", "text", 1)[0]!.name).toBe("--text-muted");
    expect(nearest(tokens, "#d00000", "text", 1)[0]!.name).toBe("--text-danger-strong");
  });
  it("matches lengths by family", () => {
    expect(nearest(tokens(), "8px", "space", 1)[0]!.name).toBe("--spacing-02");
    expect(nearest(tokens(), "8px", "radius", 1)[0]!.name).toBe("--radius-md");
    expect(nearest(tokens(), "0.5rem", "space", 1)[0]!.exact).toBe(true);
  });
  it("offers nothing rather than something far away", () => {
    expect(nearest(tokens(), "#ff00aa", "surface")).toEqual([]);
    expect(nearest(tokens(), "100px", "space")).toEqual([]);
  });
  it("won't suggest a type size too small to read", () => {
    const tokens = index({ "theme.css": ":root { --font-size-caption: 10px; --font-size-small: 12px }" });
    expect(nearest(tokens, "11px", "font-size").map((m) => m.name)).toEqual(["--font-size-small"]);
  });
  it("bridges the words other systems use", () => {
    expect(similarNames(tokens(), "--color-text-primary")[0]).toBe("--color-content-primary");
    expect(similarNames(tokens(), "--spacing-03", 2)).toEqual(["--spacing-02", "--spacing-04"]);
  });
});

it("says a theme kept in code has modes it can't list, rather than that there are none", () => {
  const profile = buildProfile(project({ "package.json": { dependencies: { "@mui/material": "7" } }, "src/theme.ts": "createTheme({ colorSchemes: { light: {}, dark: {} } })" }));
  expect(formatProfile(profile)).toMatch(/Modes: +not in CSS; read the theme code, which has a dark mode/);
});

it("follows imported package stylesheets, and lets the project's theme override them", () => {
  const tokens = index({
    "package.json": { dependencies: { "@acme/tokens": "1" } },
    "node_modules/@acme/tokens/package.json": { name: "@acme/tokens", exports: { "./vars.css": { default: "./out/vars.css" } } },
    "node_modules/@acme/tokens/out/vars.css": ":root { --x: #111; --y: #222 }",
    "src/main.ts": `import "@acme/tokens/vars.css";\nimport "./theme.css";`,
    "src/theme.css": ":root { --x: #999 }",
  });
  expect([resolveValue(tokens, "var(--x)", new Set()), resolveValue(tokens, "var(--y)", new Set())]).toEqual(["#999", "#222"]);
});
