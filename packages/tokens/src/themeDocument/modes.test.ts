import { describe, expect, it } from "vitest";
import {
  BUILDER_EXTENSION,
  ThemeDocumentError,
  combinations,
  defaultHeader,
  effectiveInputs,
  filterDocument as filterDocumentTyped,
  fontsModuleSource,
  isMediaCondition,
  mergeThemeDocuments,
  missingPerCombination,
  modeSwitchSnippet,
  readBaseInputs,
  readBuilderInputs,
  readDocumentModes,
  readThemeDocument,
  staticDeps,
  themeCssRules,
  themeDocumentToCss,
  themeFontsFromDocument,
  themeModelToCss,
  varsForSelection,
  writeBaseInputs,
  type FilterOptions,
  type ModeGroup,
} from "./index.js";

type Doc = Record<string, any>;

const filterDocument = (doc: unknown, options: FilterOptions): Doc =>
  filterDocumentTyped(doc, options);

const alias = (path: string) => ({ $type: "color", $value: `{primitive.color.${path}}` });
const dim = (v: string) => ({ $type: "dimension", $value: v });
const ramp = (a: string, b: string, c: string) => ({
  "100": { $type: "color", $value: a },
  "500": { $type: "color", $value: b },
  "900": { $type: "color", $value: c },
});

interface ThemeOptions {
  name: string;
  brandFamily: string;
  brand: [string, string, string];
  heading?: string;
  spacingBaseUnit?: number;
  radiusBase?: number;
  exportDefaultMode?: string;
}

/** A Light/Dark theme.json in the shape the Theme Builder writes, in miniature. */
function builderDoc(o: ThemeOptions): Doc {
  const heading = o.heading ?? "Inter";
  const unit = o.spacingBaseUnit ?? 4;
  const radius = o.radiusBase ?? 4;
  return {
    $description: `${o.name}, exported from the UI Organized Theme Builder`,
    $extensions: {
      [BUILDER_EXTENSION]: {
        themeName: o.name,
        brand: { mode: "family", family: o.brandFamily, primaryShade: "500" },
        neutral: { mode: "family", family: "grey", tint: 0 },
        typeScale: { base: 16, ratio: 1.2, mode: "system" },
        lineHeight: { heading: 1.2, body: 1.5, mode: "system" },
        radius: { base: radius },
        spacing: { baseUnit: unit },
        icons: { library: "lucide", package: "lucide-react" },
        exportDefaultMode: o.exportDefaultMode ?? "light",
        fonts: {
          provider: "google",
          heading: { family: heading, weights: [400, 700], available: [400, 700] },
          body: { family: "Inter", weights: [400, 600], available: [400, 600] },
        },
      },
    },
    primitive: {
      color: {
        brand: ramp(...o.brand),
        crimson: ramp("#fde8e8", "#c81e1e", "#4a0808"),
        neutral: ramp("#fafafa", "#777777", "#111111"),
      },
    },
    color: {
      light: {
        brand: alias("brand.500"),
        surface: { base: alias("neutral.100") },
        interactive: { destructive: alias("crimson.500") },
      },
      dark: {
        brand: alias("brand.100"),
        surface: { base: alias("neutral.900") },
        interactive: { destructive: alias("crimson.100") },
      },
    },
    type: {
      font: {
        heading: { $type: "fontFamily", $value: heading },
        body: { $type: "fontFamily", $value: "Inter" },
      },
      weight: {
        "heading-default": { $type: "fontWeight", $value: 700 },
        "heading-emphasis": { $type: "fontWeight", $value: 400 },
        "body-default": { $type: "fontWeight", $value: 400 },
        "body-strong": { $type: "fontWeight", $value: 600 },
      },
      size: { "body-large": dim("16px") },
      leading: { "body-large": dim("24px") },
    },
    spacing: { "space-01": dim(`${unit}px`), "space-02": dim(`${unit * 2}px`) },
    "border-radius": { "02": dim(`${radius}px`) },
    component: {
      radius: { interactive: dim(`${radius + 2}px`) },
      "control-height": { md: dim(`${24 + unit * 2}px`) },
    },
    dimension: { "06": dim("240px") },
  };
}

const ACME: ThemeOptions = {
  name: "Acme",
  brandFamily: "tangerine",
  brand: ["#fff1e6", "#bc4900", "#3d1800"],
};
const acme = () => builderDoc(ACME);
const globex = () =>
  builderDoc({
    name: "Globex",
    brandFamily: "cerulean",
    brand: ["#e6f4ff", "#0069c2", "#002240"],
    heading: "Oswald",
    radiusBase: 2,
  });

const merged = (): { doc: Doc; warnings: string[] } =>
  mergeThemeDocuments(
    [
      { doc: acme(), modeId: "acme" },
      { doc: globex(), modeId: "globex" },
    ],
    { group: { id: "brand", name: "Brand" } },
  );

describe("mergeThemeDocuments", () => {
  it("makes each theme a mode of a new group, keyed only where their values differ", () => {
    const { doc, warnings } = merged();
    const ext = doc.$extensions[BUILDER_EXTENSION];
    expect(warnings).toEqual([]);
    expect(ext.version).toBe(2);
    expect(ext.exportDefaultMode).toBeUndefined();
    expect(ext.modeGroups.map((g: ModeGroup) => g.id)).toEqual(["brand", "theme"]);
    expect(ext.tokenModes).toEqual({
      color: ["brand", "theme"],
      type: ["brand"],
      spacing: [],
      "border-radius": ["brand"],
      component: ["brand"],
      dimension: [],
    });
    // The second brand's ramp is renamed, its aliases with it; shared ramps stay shared.
    expect(Object.keys(doc.primitive.color)).toEqual([
      "brand",
      "crimson",
      "neutral",
      "brand-globex",
    ]);
    expect(doc.color.globex.light.brand.$value).toBe("{primitive.color.brand-globex.500}");
    expect(doc.color.acme.dark.surface.base.$value).toBe("{primitive.color.neutral.900}");
    expect(doc.spacing["space-01"].$value).toBe("4px");
    expect(doc.type.globex.font.heading.$value).toBe("Oswald");
  });

  it("records what each mode changes as builder inputs", () => {
    const brand = merged().doc.$extensions[BUILDER_EXTENSION].modeGroups[0];
    expect(brand).toMatchObject({ id: "brand", name: "Brand", kind: "brand", default: "acme" });
    expect(brand.modes[0]).toEqual({ id: "acme", name: "Acme" });
    expect(brand.modes[1]).toEqual({
      id: "globex",
      name: "Globex",
      overrides: { brandFamily: "cerulean", headingFamily: "Oswald", radiusBase: 2 },
    });
  });

  it("reads back to each input's values, per combination", () => {
    const model = readThemeDocument(merged().doc);
    expect(model.version).toBe(2);
    const a = readThemeDocument(acme());
    const g = readThemeDocument(globex());
    for (const theme of ["light", "dark"]) {
      expect(varsForSelection(model, { brand: "acme", theme })).toEqual(
        varsForSelection(a, { theme }),
      );
      expect(varsForSelection(model, { brand: "globex", theme })).toEqual(
        varsForSelection(g, { theme }),
      );
    }
  });

  it("refuses inputs whose shared groups don't line up, and bad ids", () => {
    const hc = acme();
    hc.$extensions[BUILDER_EXTENSION] = {
      ...hc.$extensions[BUILDER_EXTENSION],
      version: 2,
      modeGroups: [
        {
          id: "theme",
          kind: "color",
          default: "light",
          modes: [{ id: "light", scheme: "light" }],
        },
      ],
      tokenModes: { color: ["theme"] },
    };
    delete hc.color.dark;
    expect(() =>
      mergeThemeDocuments(
        [
          { doc: hc, modeId: "acme" },
          { doc: globex(), modeId: "globex" },
        ],
        { group: { id: "brand" } },
      ),
    ).toThrow(/Color modes \(dark, light\)|Color modes \(light, dark\) don't match/);
    expect(() =>
      mergeThemeDocuments(
        [
          { doc: acme(), modeId: "acme" },
          { doc: globex(), modeId: "acme" },
        ],
        {
          group: { id: "brand" },
        },
      ),
    ).toThrow(/used twice/);
    expect(() =>
      mergeThemeDocuments(
        [
          { doc: acme(), modeId: "a" },
          { doc: globex(), modeId: "b" },
        ],
        {
          group: { id: "theme" },
        },
      ),
    ).toThrow(/colour group/);
  });

  it("warns when the inputs disagree on what it can only take from the first", () => {
    const g = globex();
    g.$extensions[BUILDER_EXTENSION].exportDefaultMode = "system";
    g.$extensions[BUILDER_EXTENSION].icons = { library: "tabler" };
    const { warnings } = mergeThemeDocuments(
      [
        { doc: acme(), modeId: "acme" },
        { doc: g, modeId: "globex" },
      ],
      { group: { id: "brand" } },
    );
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toMatch(/Globex's Color group differs/);
    expect(warnings[1]).toMatch(/icon settings/);
  });
});

describe("filterDocument", () => {
  it("takes a merged theme back to the input it came from, in the Light/Dark format", () => {
    const back = filterDocument(merged().doc, { filter: { brand: ["acme"] } });
    expect(back).toEqual(acme());
  });

  it("folds the other brand into the base, values and builder inputs both", () => {
    const back = filterDocument(merged().doc, { filter: { brand: ["globex"] } });
    const ext = back.$extensions[BUILDER_EXTENSION];
    expect(ext.version).toBeUndefined();
    expect(ext.exportDefaultMode).toBe("light");
    expect(readBuilderInputs(back)).toEqual(readBuilderInputs(globex()));
    const model = readThemeDocument(back);
    const g = readThemeDocument(globex());
    expect(varsForSelection(model, { theme: "dark" })).toEqual(
      varsForSelection(g, { theme: "dark" }),
    );
    // Only the ramp the dropped brand used goes.
    expect(Object.keys(back.primitive.color)).toEqual(["crimson", "neutral", "brand-globex"]);
  });

  it("reads the same as reading with the same filter", () => {
    const { doc } = merged();
    for (const options of <FilterOptions[]>[
      { filter: { brand: ["globex"] } },
      { filter: { theme: ["dark"] } },
      { defaults: { brand: "globex", theme: "dark" } },
      { filter: { brand: ["globex", "acme"], theme: ["dark"] }, defaults: { brand: "globex" } },
    ]) {
      expect(themeDocumentToCss(filterDocument(doc, options))).toBe(
        themeDocumentToCss(doc, options),
      );
    }
  });

  it("keeps the colour group even with one mode", () => {
    const dark = filterDocument(acme(), { filter: { theme: ["dark"] } });
    const ext = dark.$extensions[BUILDER_EXTENSION];
    expect(ext.version).toBe(2);
    expect(ext.modeGroups).toEqual([
      {
        id: "theme",
        name: "Color",
        kind: "color",
        default: "dark",
        modes: [{ id: "dark", name: "Dark", scheme: "dark", contrast: "standard" }],
      },
    ]);
    expect(Object.keys(dark.color)).toEqual(["dark"]);
  });

  it("re-bases the inputs on a new default, every combination's inputs unchanged", () => {
    const { doc } = merged();
    const moved = filterDocument(doc, { defaults: { brand: "globex" } });
    const brand = moved.$extensions[BUILDER_EXTENSION].modeGroups[0];
    expect(brand.default).toBe("globex");
    // The new default is the base; the old one records what it changes from it.
    expect(brand.modes[1].overrides).toBeUndefined();
    expect(brand.modes[0].overrides).toMatchObject({
      brandFamily: "tangerine",
      headingFamily: "Inter",
    });
    expect(readBuilderInputs(moved)).toEqual(readBuilderInputs(globex()));
    for (const selection of combinations(readDocumentModes(doc).groups)) {
      expect(readBuilderInputs(moved, selection)).toEqual(readBuilderInputs(doc, selection));
    }
    expect(themeFontsFromDocument(moved)).toEqual(themeFontsFromDocument(doc));
  });

  it("drops the media query of a mode it makes the default", () => {
    const system = builderDoc({ ...ACME, exportDefaultMode: "system" });
    const dark = filterDocument(system, { defaults: { theme: "dark" } });
    // Still the Light/Dark format: dark everywhere, no longer following the OS.
    expect(dark.$extensions[BUILDER_EXTENSION].exportDefaultMode).toBe("dark");
    expect(dark.$extensions[BUILDER_EXTENSION].version).toBeUndefined();
    // Light stays the default here, so dark keeps following the OS.
    const light = filterDocument(system, { defaults: { theme: "light" } });
    expect(light.$extensions[BUILDER_EXTENSION].exportDefaultMode).toBe("system");
  });

  it("names the group or mode it doesn't know", () => {
    expect(() => filterDocument(acme(), { filter: { brand: ["x"] } })).toThrow(
      /no mode group "brand"/,
    );
    expect(() => filterDocument(acme(), { defaults: { theme: "hc" } })).toThrow(
      /Color has no mode "hc" \(it has light, dark\)/,
    );
    expect(() =>
      filterDocument(acme(), { filter: { theme: ["light"] }, defaults: { theme: "dark" } }),
    ).toThrow(/default "dark" isn't one of the modes kept/);
  });
});

describe("readThemeDocument (mode groups)", () => {
  it("re-keys a category nested in another order", () => {
    const { doc } = merged();
    const ext = doc.$extensions[BUILDER_EXTENSION];
    ext.tokenModes.color = ["theme", "brand"];
    const flipped: Record<string, any> = {};
    for (const theme of ["light", "dark"]) {
      flipped[theme] = { acme: doc.color.acme[theme], globex: doc.color.globex[theme] };
    }
    doc.color = flipped;
    const model = readThemeDocument(doc);
    expect(model.deps.color).toEqual(["brand", "theme"]);
    expect(themeModelToCss(model)).toBe(themeModelToCss(readThemeDocument(merged().doc)));
  });

  it("lists every structural problem at once", () => {
    const { doc } = merged();
    delete doc.color.globex.dark;
    doc.color.globex.dusk = {};
    delete doc.type.acme.size;
    try {
      readThemeDocument(doc);
      expect.unreachable();
    } catch (err) {
      expect((err as ThemeDocumentError).problems).toEqual([
        'color.globex.dusk: "dusk" isn\'t a mode of Color (tokenModes.color nests it by brand, theme)',
        "color.globex.dark: missing (tokenModes.color nests it by brand, theme)",
        "type.globex: declares --type-size-body-large, which type.acme doesn't",
      ]);
    }
  });

  it("validates the groups", () => {
    const withGroups = (modeGroups: unknown, tokenModes?: unknown): Doc => {
      const doc = acme();
      Object.assign(doc.$extensions[BUILDER_EXTENSION], {
        version: 2,
        modeGroups,
        ...(tokenModes ? { tokenModes } : {}),
      });
      return doc;
    };
    const color = {
      id: "theme",
      kind: "color",
      default: "light",
      modes: [
        { id: "light", scheme: "light" },
        { id: "dark", scheme: "dark" },
      ],
    };
    const problems = (doc: Doc) => {
      try {
        readDocumentModes(doc);
        return [];
      } catch (err) {
        return (err as ThemeDocumentError).problems;
      }
    };
    expect(problems(withGroups([{ id: "Brand", modes: [{ id: "a" }] }, color]))).toEqual([
      'modeGroups[0].id: "Brand" isn\'t a valid group id (lower-case letters, digits and hyphens, starting with a letter)',
    ]);
    expect(problems(withGroups([{ id: "brand", modes: [{ id: "a" }] }]))).toEqual([
      'modeGroups: needs a colour group, with id "theme" and kind "color"',
    ]);
    expect(
      problems(
        withGroups([
          { id: "brand", kind: "color", default: "z", modes: [{ id: "a" }, { id: "a" }] },
          { ...color, modes: [{ id: "light" }, { id: "dark", scheme: "dark", media: "screen" }] },
        ]),
      ),
    ).toEqual([
      'modeGroups "brand": the colour group is the one with id "theme" and kind "color"; a theme has exactly one',
      'modeGroups "brand": mode id "a" is used twice',
      'modeGroups "brand": default "z" isn\'t one of its modes',
      'modeGroups "theme" modes[0].scheme: a colour mode needs "light" or "dark"',
      'modeGroups "theme" modes[1].media: "screen" isn\'t a parenthesized media condition, e.g. "(prefers-color-scheme: dark)"',
    ]);
    expect(
      problems(
        withGroups([color], { color: [], spacing: ["nope"], dimension: ["theme"], bogus: [] }),
      ),
    ).toEqual([
      'tokenModes.spacing: no mode group "nope"',
      "tokenModes.dimension: the layout constants can't vary by mode",
      'tokenModes.bogus: "bogus" isn\'t a token category (color, type, spacing, border-radius, component, dimension)',
      'tokenModes.color: must include "theme", the colour group',
    ]);
    // Without tokenModes, the groups' declared overrides decide.
    const density = {
      id: "density",
      modes: [{ id: "default" }, { id: "mobile", overrides: { spacingBaseUnit: 5 } }],
    };
    expect(readDocumentModes(withGroups([density, color])).tokenModes).toEqual(
      staticDeps(readDocumentModes(withGroups([density, color])).groups),
    );
  });

  it("puts the colour group last whatever order the file lists them in", () => {
    const { doc } = merged();
    const ext = doc.$extensions[BUILDER_EXTENSION];
    ext.modeGroups.reverse();
    expect(readThemeDocument(doc).groups.map((g) => g.id)).toEqual(["brand", "theme"]);
  });

  it("maps the Light/Dark defaultMode option onto the colour group", () => {
    const { doc } = merged();
    const color = (options: { defaultMode: "light" | "dark" | "system" }) =>
      readThemeDocument(doc, options).groups.find((g) => g.id === "theme")!;
    expect(color({ defaultMode: "dark" }).default).toBe("dark");
    const system = color({ defaultMode: "system" });
    expect(system.default).toBe("light");
    expect(system.modes[1]!.media).toBe("(prefers-color-scheme: dark)");
    // Pinning a mode stops following the OS colour scheme, and keeps other media.
    const ext = doc.$extensions[BUILDER_EXTENSION];
    ext.modeGroups[1].modes[1].media = "(prefers-color-scheme: dark)";
    ext.modeGroups[1].modes.push({
      id: "hc",
      name: "HC",
      scheme: "light",
      contrast: "high",
      media: "(prefers-contrast: more)",
    });
    for (const brand of ["acme", "globex"]) doc.color[brand].hc = doc.color[brand].light;
    const pinned = color({ defaultMode: "light" });
    expect(pinned.modes.map((m) => m.media)).toEqual([
      undefined,
      undefined,
      "(prefers-contrast: more)",
    ]);
    expect(() =>
      readThemeDocument(filterDocument(doc, { filter: { theme: ["dark"] } }), {
        defaultMode: "light",
      }),
    ).toThrow(/needs a light colour mode/);
  });

  it("folds a non-colour group the filter leaves with one mode", () => {
    const model = readThemeDocument(merged().doc, { filter: { brand: ["globex"] } });
    expect(model.groups.map((g) => g.id)).toEqual(["theme"]);
    expect(model.deps.color).toEqual(["theme"]);
    expect(model.version).toBe(1);
  });
});

describe("the stylesheet of a theme with mode groups", () => {
  it("lists the groups in its header, and a Light/Dark theme keeps its old one", () => {
    const model = readThemeDocument(merged().doc);
    expect(defaultHeader(model)).toBe(
      "/* Acme, built from theme.json.\n" +
        "   Modes: set the attribute on <html>, or on any element for that part of the page.\n" +
        "   * marks the default; a media query picks its mode when no attribute is set.\n" +
        "     data-brand  acme*, globex\n" +
        "     data-theme  light*, dark */\n",
    );
    expect(defaultHeader(readThemeDocument(acme()))).toBe(
      "/* Acme, built from theme.json.\n   Default mode: light. */\n",
    );
  });

  it("emits the brand-only categories on the v1 layout and colours by combination", () => {
    const rules = themeCssRules(readThemeDocument(merged().doc));
    const firsts = rules.map((r) => (r.media ? `@media ${r.media} ` : "") + r.selectors[0]);
    expect(firsts.slice(0, 7)).toEqual([
      ":root",
      '[data-brand="acme"]',
      '[data-brand="globex"]',
      '[data-brand="acme"][data-theme="light"]',
      '[data-brand="acme"][data-theme="dark"]',
      '[data-brand="globex"][data-theme="light"]',
      '[data-brand="globex"][data-theme="dark"]',
    ]);
  });

  it("joins media conditions, wrapping any that aren't a single feature", () => {
    expect(isMediaCondition("(prefers-contrast: more)")).toBe(true);
    expect(isMediaCondition("(pointer: coarse) or (max-width: 600px)")).toBe(true);
    expect(isMediaCondition("screen")).toBe(false);
    expect(isMediaCondition("(a) { } (b)")).toBe(false);
    expect(isMediaCondition("(a))(")).toBe(false);
    const { doc } = merged();
    const ext = doc.$extensions[BUILDER_EXTENSION];
    ext.modeGroups[0].modes[1].media = "(min-width: 900px) or (pointer: coarse)";
    ext.modeGroups[1].modes[1].media = "(prefers-color-scheme: dark)";
    const media = themeCssRules(readThemeDocument(doc)).flatMap((r) => (r.media ? [r.media] : []));
    expect(media).toContain(
      "((min-width: 900px) or (pointer: coarse)) and (prefers-color-scheme: dark)",
    );
  });
});

describe("builder inputs", () => {
  it("reads a document's base and a combination's effective inputs", () => {
    const { doc } = merged();
    expect(readBuilderInputs(doc).headingFamily).toBe("Inter");
    const globexInputs = readBuilderInputs(doc, { brand: "globex" });
    expect(globexInputs).toEqual(readBuilderInputs(globex()));
  });

  it("lets a later group's override of the same input win", () => {
    const groups: ModeGroup[] = [
      {
        id: "brand",
        name: "Brand",
        kind: "brand",
        default: "a",
        modes: [
          { id: "a", name: "A" },
          { id: "b", name: "B", overrides: { spacingBaseUnit: 6 } },
        ],
      },
      {
        id: "density",
        name: "Density",
        kind: "density",
        default: "d",
        modes: [
          { id: "d", name: "D" },
          { id: "m", name: "M", overrides: { spacingBaseUnit: 5 } },
        ],
      },
    ];
    expect(effectiveInputs({ spacingBaseUnit: 4 }, groups, { brand: "b", density: "m" })).toEqual({
      spacingBaseUnit: 5,
    });
    expect(effectiveInputs({ spacingBaseUnit: 4 }, groups, { brand: "b", density: "d" })).toEqual({
      spacingBaseUnit: 6,
    });
    expect(staticDeps(groups)).toMatchObject({
      color: [],
      spacing: ["brand", "density"],
      component: ["brand", "density"],
      type: [],
    });
  });

  it("writes inputs back where the builder writes them", () => {
    const doc = acme();
    const ext = doc.$extensions[BUILDER_EXTENSION];
    const inputs = readBaseInputs(ext, doc.type);
    expect(writeBaseInputs(ext, inputs)).toEqual(ext);
  });
});

describe("coverage, fonts and the switch snippet", () => {
  it("names the combinations missing a required token", () => {
    // The reader refuses a combination that lacks what its siblings declare,
    // so coverage is about the contract: check one token no combination has.
    const model = readThemeDocument(merged().doc);
    expect(missingPerCombination(model, ["--brand", "--color-surface-base"])).toEqual([]);
    const gaps = missingPerCombination(model, ["--brand", "--color-missing"]);
    expect(gaps.map((g) => g.name)).toEqual([
      "Acme · Light",
      "Acme · Dark",
      "Globex · Light",
      "Globex · Dark",
    ]);
    expect(gaps[0]!.missing).toEqual(["--color-missing"]);
  });

  it("loads every family any combination uses", () => {
    const fonts = themeFontsFromDocument(merged().doc);
    expect(fonts.map((f) => [f.family, f.weights])).toEqual([
      ["Inter", [400, 600, 700]],
      ["Oswald", [400, 700]],
    ]);
    expect(fontsModuleSource(fonts)).toContain(
      'href: "https://fonts.googleapis.com/css2?family=Oswald:wght@400;700&display=swap",',
    );
  });

  it("shows how to switch each group", () => {
    const { groups } = readThemeDocument(merged().doc);
    expect(modeSwitchSnippet(groups)).toEqual({
      html:
        "<!-- Set a mode per group on <html>, or on any element for that part of the page. -->\n" +
        '<html data-brand="acme" data-theme="light">',
      js:
        'document.documentElement.dataset.brand = "globex"; // Brand: "acme" | "globex"\n' +
        'document.documentElement.dataset.theme = "dark"; // Color: "light" | "dark"',
    });
  });

  it("enumerates combinations in the order Figma modes take", () => {
    const { groups } = readThemeDocument(merged().doc);
    expect(combinations(groups).map((s) => `${s.brand}/${s.theme}`)).toEqual([
      "acme/light",
      "acme/dark",
      "globex/light",
      "globex/dark",
    ]);
  });
});
