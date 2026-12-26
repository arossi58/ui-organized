import { readdirSync, readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { inverseToneSelector } from "../tone.js";
import {
  ThemeDocumentError,
  comboKey,
  comboName,
  combinations,
  defaultSelection,
  describeColorDefault,
  implicitV1Groups,
  inverseMode,
  readThemeDocument,
  themeCssRules,
  themeDocumentToCss,
  varsForSelection,
  type ModeGroup,
} from "./index.js";

/** A small Light/Dark theme.json in the shape the Theme Builder writes. */
function v1Doc(exportDefaultMode?: string): Record<string, any> {
  return {
    $extensions: {
      "com.ui-organized.theme-builder": {
        themeName: "Fixture",
        ...(exportDefaultMode ? { exportDefaultMode } : {}),
      },
    },
    primitive: {
      color: {
        neutral: {
          "100": { $type: "color", $value: "#fafafa" },
          "2300": { $type: "color", $value: "#111111" },
        },
      },
    },
    color: {
      light: {
        surface: { base: { $type: "color", $value: "{primitive.color.neutral.100}" } },
        brand: { $type: "color", $value: "#bc4900" },
      },
      dark: {
        surface: { base: { $type: "color", $value: "{primitive.color.neutral.2300}" } },
        brand: { $type: "color", $value: "#ff8a3d" },
      },
    },
    type: {
      font: { heading: { $type: "fontFamily", $value: "Oswald" } },
      size: { "body-large": { $type: "dimension", $value: "16px" } },
      leading: { "body-large": { $type: "dimension", $value: "24px" } },
    },
    spacing: { "space-01": { $type: "dimension", $value: "4px" } },
    "border-radius": { "02": { $type: "dimension", $value: "4px" } },
    component: {
      radius: { interactive: { $type: "dimension", $value: "6px" } },
      button: { "small-horizontal": { $type: "dimension", $value: "8px" } },
    },
  };
}

describe("readThemeDocument (Light/Dark documents)", () => {
  it("reads the implicit colour group, its two modes and the shared categories", () => {
    const model = readThemeDocument(v1Doc());
    expect(model.version).toBe(1);
    expect(model.name).toBe("Fixture");
    expect(model.groups).toEqual(implicitV1Groups("light"));
    expect(model.deps.color).toEqual(["theme"]);
    expect(model.deps.spacing).toEqual([]);
    expect(model.vars.color.light).toEqual({
      "--color-surface-base": "#fafafa",
      "--brand": "#bc4900",
    });
    expect(model.vars.color.dark!["--color-surface-base"]).toBe("#111111");
    expect(model.vars.type[""]).toEqual({
      "--type-font-heading": "'Oswald', sans-serif",
      "--type-size-body-large": "16px",
      "--type-leading-body-large": "24px",
    });
    expect(model.vars.component[""]).toEqual({
      "--radius-interactive": "6px",
      "--Button-Small-horizontal": "8px",
    });
    // The layout constants the file doesn't carry are filled in.
    expect(model.vars.dimension[""]!["--z-index-popover"]).toBe("1200");
  });

  it("takes the default mode from the document, and an option overrides it", () => {
    expect(readThemeDocument(v1Doc("dark")).groups[0]!.default).toBe("dark");
    expect(readThemeDocument(v1Doc("dark"), { defaultMode: "light" }).groups[0]!.default).toBe(
      "light",
    );
    const system = readThemeDocument(v1Doc("system"));
    expect(system.groups[0]!.default).toBe("light");
    expect(system.groups[0]!.modes[1]!.media).toBe("(prefers-color-scheme: dark)");
    expect(describeColorDefault(system.groups)).toBe("system");
    expect(readThemeDocument(v1Doc("nonsense")).groups[0]!.default).toBe("light");
  });

  it("merges one combination's values in :root order", () => {
    const model = readThemeDocument(v1Doc());
    const vars = varsForSelection(model, { theme: "dark" });
    expect(Object.keys(vars)[0]).toBe("--color-surface-base");
    expect(vars["--color-surface-base"]).toBe("#111111");
    expect(vars["--spacing-space-01"]).toBe("4px");
  });
});

describe("readThemeDocument errors", () => {
  it("refuses what isn't a theme.json", () => {
    expect(() => readThemeDocument([])).toThrow(/must be a JSON object/);
    expect(() => readThemeDocument({ metadata: {}, color: { modes: {} } })).toThrow(
      /legacy theme config/,
    );
  });

  it("needs both colour modes in a document without mode groups", () => {
    const doc = v1Doc();
    delete doc.color.dark;
    expect(() => readThemeDocument(doc)).toThrow(/no color\.dark group/);
  });

  it("names every token it can't write, in one error", () => {
    const doc = v1Doc();
    doc.color.light.surface.base.$value = "{primitive.color.nope.100}";
    doc.spacing["space-01"].$value = "";
    try {
      readThemeDocument(doc);
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ThemeDocumentError);
      expect((err as ThemeDocumentError).problems).toEqual([
        "color.light.surface.base: {primitive.color.nope.100} doesn't resolve to a token",
        "spacing.space-01: empty $value",
      ]);
      expect((err as Error).message).toMatch(/^theme\.json has 2 tokens that can't be written/);
    }
  });

  it("refuses a format version it doesn't know", () => {
    const doc = v1Doc();
    doc.$extensions["com.ui-organized.theme-builder"].version = 99;
    expect(() => readThemeDocument(doc)).toThrow(/format version 99/);
  });
});

describe("themeDocumentToCss (Light/Dark documents)", () => {
  const selectors = (doc: unknown) =>
    themeCssRules(readThemeDocument(doc)).map((r) =>
      r.media ? `@media ${r.media} ${r.selectors.join(", ")}` : r.selectors.join(", "),
    );

  it("lays out :root, the mode blocks and the inverse sections as every release has", () => {
    expect(selectors(v1Doc("light"))).toEqual([
      ":root",
      '[data-theme="light"]',
      '[data-theme="dark"]',
      inverseToneSelector("light"),
      inverseToneSelector("dark", { unthemedRoot: true }),
    ]);
    expect(selectors(v1Doc("dark"))).toEqual([
      ":root",
      '[data-theme="light"]',
      '[data-theme="dark"]',
      inverseToneSelector("light", { unthemedRoot: true }),
      inverseToneSelector("dark"),
    ]);
  });

  it("follows the OS before the mode blocks, and gives inverse sections light under a dark OS last", () => {
    expect(selectors(v1Doc("system"))).toEqual([
      ":root",
      "@media (prefers-color-scheme: dark) :root:not([data-theme])",
      '[data-theme="light"]',
      '[data-theme="dark"]',
      inverseToneSelector("light"),
      inverseToneSelector("dark", { unthemedRoot: true }),
      '@media (prefers-color-scheme: dark) :where(:root:not([data-theme])) [data-tone="inverse"]',
    ]);
  });

  it("puts the default mode's colours and every shared token on :root", () => {
    const [root] = themeCssRules(readThemeDocument(v1Doc("dark")));
    const vars = Object.fromEntries(root!.declarations);
    expect(vars["--color-surface-base"]).toBe("#111111");
    expect(vars["--spacing-space-01"]).toBe("4px");
    expect(vars["--dimension-06"]).toBe("240px");
  });

  it("opens inverse blocks with their colour scheme", () => {
    const rules = themeCssRules(readThemeDocument(v1Doc()));
    const inverse = rules.find((r) => r.selectors[0] === inverseToneSelector("light"))!;
    expect(inverse.declarations[0]).toEqual(["color-scheme", "light"]);
    expect(inverse.declarations.slice(1)).toEqual(
      Object.entries(readThemeDocument(v1Doc()).vars.color.light!),
    );
  });

  it("formats blocks and media blocks, and keeps a theme name from closing the header", () => {
    const doc = v1Doc("system");
    doc.$extensions["com.ui-organized.theme-builder"].themeName = "Evil */ name";
    const css = themeDocumentToCss(doc);
    expect(css.startsWith("/* Evil * / name, built from theme.json.\n")).toBe(true);
    // Each block that sets colours leads with its mode's color-scheme (#235).
    expect(css).toContain(
      "Default mode: system (follows prefers-color-scheme). */\n\n\n:root {\n  color-scheme: light;\n",
    );
    expect(css).toContain(
      "@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n    color-scheme: dark;\n    --color-surface-base: #111111;\n",
    );
    expect(css).toContain('[data-theme="dark"] {\n  color-scheme: dark;\n');
    expect(css.endsWith("}\n")).toBe(true);
    expect(
      themeDocumentToCss(doc, { header: "/* h */\n" }).startsWith("/* h */\n\n\n:root {"),
    ).toBe(true);
  });
});

describe("mode helpers", () => {
  const groups: ModeGroup[] = [
    {
      id: "brand",
      name: "Brand",
      kind: "brand",
      default: "acme",
      modes: [
        { id: "acme", name: "Acme" },
        { id: "globex", name: "Globex" },
      ],
    },
    {
      id: "theme",
      name: "Color",
      kind: "color",
      default: "light",
      modes: [
        { id: "light", name: "Light", scheme: "light", contrast: "standard" },
        { id: "dark", name: "Dark", scheme: "dark", contrast: "standard" },
        { id: "hc", name: "High contrast", scheme: "light", contrast: "high" },
        { id: "dark-hc", name: "Dark high contrast", scheme: "dark", contrast: "high" },
      ],
    },
  ];

  it("enumerates combinations, the first group varying slowest", () => {
    const all = combinations(groups);
    expect(all).toHaveLength(8);
    expect(all[0]).toEqual({ brand: "acme", theme: "light" });
    expect(all[4]).toEqual({ brand: "globex", theme: "light" });
    expect(combinations(groups, [])).toEqual([{}]);
    expect(combinations(groups, ["theme"])).toHaveLength(4);
  });

  it("keys and names a combination", () => {
    const sel = { brand: "globex", theme: "dark" };
    expect(comboKey(["brand", "theme"], sel)).toBe("globex|dark");
    expect(comboKey([], sel)).toBe("");
    expect(comboName(groups, ["brand", "theme"], sel)).toBe("Globex · Dark");
    expect(defaultSelection(groups)).toEqual({ brand: "acme", theme: "light" });
  });

  it("pairs each colour mode with the opposite scheme at the same contrast", () => {
    const color = groups[1]!;
    const mode = (id: string) => color.modes.find((m) => m.id === id)!;
    expect(inverseMode(color, mode("light"))?.id).toBe("dark");
    expect(inverseMode(color, mode("hc"))?.id).toBe("dark-hc");
    expect(inverseMode(color, mode("dark-hc"))?.id).toBe("hc");
    // No high-contrast partner: fall back to the standard one.
    const noDarkHc = { ...color, modes: color.modes.slice(0, 3) };
    expect(inverseMode(noDarkHc, mode("hc"))?.id).toBe("dark");
    // No mode of the other scheme at all.
    const lightOnly = { ...color, modes: [mode("light")] };
    expect(inverseMode(lightOnly, mode("light"))).toBeUndefined();
  });
});

describe("the module's runtime", () => {
  // The Figma plugin bundles this module into its sandbox at es2017. esbuild
  // lowers syntax to that, but not methods: one of these would be undefined
  // there, and fail only inside Figma.
  it("calls no built-in newer than the Figma sandbox has", () => {
    const dir = new URL(".", import.meta.url);
    const newer =
      /\.at\(|Object\.hasOwn|\.replaceAll\(|structuredClone|\.findLast|\.toSorted|\.toReversed|Object\.groupBy/;
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .filter((f) => newer.test(readFileSync(new URL(f, dir), "utf8")));
    expect(offenders).toEqual([]);
  });
});
