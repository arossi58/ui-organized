/**
 * Mode groups in the builder: the actions the Themes page calls, and the
 * theme.json, stylesheet and fonts a theme with groups exports.
 */

import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  BUILDER_INPUT_KEYS,
  mergeThemeDocuments,
  readDocumentModes,
  readThemeDocument,
  themeFontsFromDocument,
} from "@ui-organized/tokens/theme-document";
import { generateSpacingScale } from "@ui-organized/utils";
import { baseState, useBuilderStore } from "./themeState";
import { buildReadme, buildThemeTokens, isLightDark } from "../utils/buildConfig";
import { buildThemeCss } from "../utils/buildCss";
import { buildFontsModule } from "../utils/buildFonts";
import { MODE_SETTINGS, describeChanges } from "./modeSettings";

type Doc = Record<string, any>;

const s = () => useBuilderStore.getState();
const initial = useBuilderStore.getState();
const exported = () => buildThemeTokens(baseState(s())) as Doc;

const golden = (name: string): Doc =>
  JSON.parse(
    readFileSync(new URL(`../utils/__goldens__/${name}/theme.json.golden`, import.meta.url), "utf8"),
  );

beforeEach(() => useBuilderStore.setState(initial, true));

/** Acme (the base) and Globex (cerise, Fraunces headings), by Light and Dark. */
function twoBrands() {
  s().setThemeName("Acme");
  const brand = s().addModeGroup("brand");
  s().renameMode(brand, "default", "Acme");
  s().setModeId(brand, "default", "acme");
  s().renameMode(brand, "brand-1", "Globex");
  s().setModeId(brand, "brand-1", "globex");
  s().setEditScope({ group: brand, mode: "globex" });
  s().setBrandFamily("cerise");
  s().setHeadingFont("Fraunces", { default: 400, emphasis: 500, strong: 600, heavy: 700 });
  s().setEditScope(null);
  return brand;
}

describe("a Light/Dark theme", () => {
  it("stays in the Light/Dark format, however its groups are touched and put back", () => {
    expect(isLightDark(s())).toBe(true);
    const id = s().addModeGroup("custom");
    expect(isLightDark(s())).toBe(false);
    s().removeModeGroup(id);
    expect(isLightDark(s())).toBe(true);
    expect(exported()).toEqual(buildThemeTokens(initial));
  });
});

describe("a Brand group", () => {
  it("starts from the theme as it is, and a second brand to change", () => {
    s().setThemeName("Acme");
    const id = s().addModeGroup("brand");
    const group = s().modeGroups.find((g) => g.id === id)!;
    expect(group).toMatchObject({ id: "brand", kind: "brand", default: "default" });
    expect(group.modes.map((m) => m.name)).toEqual(["Default", "Brand 1"]);
    // Before the colour group, which stays last.
    expect(s().modeGroups.map((g) => g.id)).toEqual(["brand", "theme"]);
  });

  it("numbers new brands without repeating a name", () => {
    s().addBrand();
    s().addBrand();
    const names = () => s().modeGroups.find((g) => g.id === "brand")!.modes.map((m) => m.name);
    expect(names()).toEqual(["Default", "Brand 1", "Brand 2"]);
    s().deleteMode("brand", "brand-1");
    s().addBrand();
    expect(names()).toEqual(["Default", "Brand 2", "Brand 3"]);
  });

  it("writes an edit in a brand's scope to its overrides", () => {
    twoBrands();
    expect(s().base.brandFamily).not.toBe("cerise");
    expect(s().modeGroups[0]!.modes[1]!.overrides).toMatchObject({
      brandFamily: "cerise",
      headingFamily: "Fraunces",
    });
  });

  it("exports colours by brand and colour mode, each brand aliasing its own ramp", () => {
    twoBrands();
    const doc = exported();
    const ext = doc.$extensions["com.ui-organized.theme-builder"];
    expect(ext.version).toBe(2);
    expect(ext.tokenModes).toMatchObject({ color: ["brand", "theme"], type: ["brand"], spacing: [] });
    expect(Object.keys(doc.color)).toEqual(["acme", "globex"]);
    expect(Object.keys(doc.color.globex)).toEqual(["light", "dark"]);
    expect(doc.color.acme.light.interactive["primary-default"].$value).toMatch(
      /^\{primitive\.color\.brand\./,
    );
    expect(doc.color.globex.light.interactive["primary-default"].$value).toMatch(
      /^\{primitive\.color\.brand-globex\./,
    );
    expect(doc.type.globex.font.heading.$value).toBe("Fraunces");
    // Spacing varies by nothing, so it stays flat.
    expect(doc.spacing["space-01"].$value).toBe("4px");
    expect(() => readThemeDocument(doc)).not.toThrow();
  });

  it("writes a stylesheet with a block per brand", () => {
    twoBrands();
    const css = buildThemeCss(baseState(s()));
    expect(css).toContain('[data-brand="globex"]');
    expect(css).toContain("Fraunces");
  });

  it("loads the fonts of every brand", () => {
    twoBrands();
    const families = themeFontsFromDocument(exported()).map((f) => f.family);
    expect(families).toContain("Fraunces");
    expect(buildFontsModule(baseState(s()))).toContain("Fraunces");
  });

  it("explains the modes in the README", () => {
    twoBrands();
    const readme = buildReadme(baseState(s()));
    expect(readme).toContain("**Brand**, `data-brand`: `acme` (Acme, default), `globex` (Globex)");
    expect(readme).toContain('<html data-brand="acme" data-theme="light">');
    expect(readme).toContain("**Semantic**: Brand × Color, 4 modes");
    expect(readme).toContain("**Typography**: Brand, 2 modes");
    expect(readme).toContain("**Scale**: one mode");
  });

  it("loads its own export back, groups, overrides and all, with nothing replaced", () => {
    twoBrands();
    const doc = exported();
    const groups = s().modeGroups;
    const base = s().base;
    useBuilderStore.setState(initial, true);
    expect(s().loadFromThemeJson(doc)).toEqual([]);
    expect(s().modeGroups).toEqual(groups);
    // A family neutral's hex mirrors its ramp after any load, Light/Dark too.
    expect({ ...s().base, neutralHex: base.neutralHex }).toEqual(base);
    expect(exported()).toEqual(doc);
  });

  it("makes another brand the default by moving its overrides into the base", () => {
    const brand = twoBrands();
    const before = exported();
    const acme = s().base.brandFamily;
    s().setGroupDefault(brand, "globex");
    expect(s().base.brandFamily).toBe("cerise");
    expect(s().base.headingFamily).toBe("Fraunces");
    const group = s().modeGroups[0]!;
    expect(group.default).toBe("globex");
    expect(group.modes.find((m) => m.id === "globex")!.overrides).toBeUndefined();
    expect(group.modes.find((m) => m.id === "acme")!.overrides).toMatchObject({ brandFamily: acme });
    // Every combination's values are the same; only which one is the default moved.
    const after = exported();
    expect(after.color.globex.dark).toEqual(
      JSON.parse(
        JSON.stringify(before.color.globex.dark).split("brand-globex.").join("brand."),
      ),
    );
  });

  it("renames a mode's id everywhere it's used", () => {
    const brand = twoBrands();
    s().setEditScope({ group: brand, mode: "globex" });
    s().setPreviewSelection({ brand: "globex" });
    expect(s().setModeId(brand, "globex", "Not a slug")).toBe(false);
    expect(s().setModeId(brand, "globex", "acme")).toBe(false);
    expect(s().setModeId(brand, "globex", "initech")).toBe(true);
    expect(s().editScope).toEqual({ group: brand, mode: "initech" });
    expect(s().previewSelection.brand).toBe("initech");
  });

  it("resets a mode's overrides", () => {
    const brand = twoBrands();
    s().setEditScope({ group: brand, mode: "globex" });
    s().resetOverrides(["headingFamily"]);
    const overrides = s().modeGroups[0]!.modes[1]!.overrides!;
    expect(overrides).toMatchObject({ brandFamily: "cerise" });
    expect(overrides).not.toHaveProperty("headingFamily");
    s().resetOverrides();
    expect(s().modeGroups[0]!.modes[1]!.overrides).toBeUndefined();
    expect(s().brandFamily).toBe(s().base.brandFamily);
  });

  // Mars 1300 takes a dark label under WCAG and a light one under APCA, so the
  // standard is visible in the exported label as well as in the overrides.
  it("lets one brand hold its colours to APCA while the base stays on WCAG", () => {
    s().setBrandFamily("mars");
    s().setBrandShade("1300");
    const brand = s().addModeGroup("brand");
    s().setModeId(brand, "default", "acme");
    s().setModeId(brand, "brand-1", "globex");
    s().setEditScope({ group: brand, mode: "globex" });
    s().setContrastStandard("apca");
    s().setEditScope(null);

    expect(s().base.contrastStandard).toBe("wcag");
    const globex = s().modeGroups.find((g) => g.id === brand)!.modes[1]!;
    expect(globex.overrides).toEqual({ contrastStandard: "apca" });
    expect(describeChanges(globex)).toBe("contrast standard");

    const doc = exported();
    const label = (mode: string) => doc.color[mode].light.interactive.contents.$value;
    expect(label("acme")).not.toBe(label("globex"));
    s().setPreviewSelection({ brand: "globex" });
    expect(s().preview.contrastStandard).toBe("apca");
  });

  it("previews any brand in any colour mode", () => {
    twoBrands();
    s().setPreviewSelection({ brand: "globex" });
    s().setPreviewMode("dark");
    expect(s().preview.brandFamily).toBe("cerise");
    expect(s().preview.scheme).toBe("dark");
    // The panels keep editing the base.
    expect(s().brandFamily).toBe(s().base.brandFamily);
  });
});

describe("what a mode changes", () => {
  it("names every input by the setting the panels show it under", () => {
    const named = MODE_SETTINGS.flatMap(([, keys]) => keys);
    expect([...named].sort()).toEqual([...BUILDER_INPUT_KEYS].sort());
  });

  it("calls one brand pick one change, though it writes four inputs", () => {
    twoBrands();
    const globex = s().modeGroups[0]!.modes[1]!;
    expect(Object.keys(globex.overrides!).length).toBeGreaterThan(2);
    expect(describeChanges(globex)).toBe("brand color and heading font");
    expect(describeChanges({ overrides: { radiusBase: 2, spacingBaseUnit: 5, bodyFamily: "Inter" } })).toBe(
      "3 settings",
    );
    expect(describeChanges({})).toBe("");
  });
});

describe("a Density group", () => {
  it("gives Mobile a roomier spacing unit that follows a coarse pointer", () => {
    s().addModeGroup("density");
    const mobile = s().modeGroups[0]!.modes[1]!;
    expect(mobile).toMatchObject({ id: "mobile", media: "(pointer: coarse)", overrides: { spacingBaseUnit: 5 } });
    const doc = exported();
    expect(doc.spacing.mobile["space-01"].$value).toBe("5px");
    expect(doc.spacing.default["space-01"].$value).toBe("4px");
    // Control heights read the spacing scale, so they move too.
    expect(Object.keys(doc.component)).toEqual(["default", "mobile"]);
    expect(Object.keys(doc.color)).toEqual(["light", "dark"]);
    s().setPreviewSelection({ density: "mobile" });
    expect(s().preview.spacingScale).toEqual(generateSpacingScale(5));
  });
});

describe("a high-contrast colour mode", () => {
  it("resolves its colours at high contrast", () => {
    const id = s().addMode("theme", {
      name: "High contrast",
      scheme: "light",
      contrast: "high",
      media: "(prefers-contrast: more)",
    });
    expect(id).toBe("high-contrast");
    const doc = exported();
    expect(Object.keys(doc.color)).toEqual(["light", "dark", "high-contrast"]);
    // Text walks further from the surfaces than Light's.
    const differs = Object.keys(doc.color.light.content).filter(
      (k) => doc.color["high-contrast"].content[k].$value !== doc.color.light.content[k].$value,
    );
    expect(differs.length).toBeGreaterThan(0);
    expect(doc.color["high-contrast"].surface).toEqual(doc.color.light.surface);
    expect(buildThemeCss(baseState(s()))).toContain('[data-theme="high-contrast"]');
    s().setPreviewSelection({ theme: "high-contrast" });
    expect(s().preview.contrast).toBe("high");
  });

  it("can't remove a group's default mode, or the colour group", () => {
    s().removeMode("theme", "light");
    s().removeModeGroup("theme");
    expect(s().modeGroups[0]!.modes.map((m) => m.id)).toEqual(["light", "dark"]);
  });
});

describe("another theme as a mode", () => {
  it("adds it as a brand, its inputs that differ as the overrides", () => {
    const { group: brand, mode: id } = s().importAsMode(golden("custom"), { group: "brand" });
    expect(brand).toBe("brand");
    expect(id).toBe("kitchen-sink-teal");
    const group = s().modeGroups.find((g) => g.id === "brand")!;
    expect(group.modes.map((m) => m.name)).toEqual(["Default", "Kitchen Sink Teal"]);
    expect(group.modes[1]!.overrides).toMatchObject({
      brandMode: "custom",
      brandHex: "#0f8f87",
      headingFamily: "Oswald",
      spacingBaseUnit: 5,
      radiusBase: 6,
    });
    s().setPreviewSelection({ brand: id });
    expect(s().preview.headingFamily).toBe("Oswald");
  });
});

describe("a theme `uiorg theme merge` made", () => {
  it("loads, and exports again with nothing replaced", () => {
    const teal = golden("custom");
    const plain = golden("default");
    const { doc } = mergeThemeDocuments(
      [
        { doc: plain, modeId: "plain", name: "Plain" },
        { doc: teal, modeId: "teal", name: "Teal" },
      ],
      { group: { id: "brand", name: "Brand" } },
    );
    expect(s().loadFromThemeJson(doc)).toEqual([]);
    expect(readDocumentModes(exported()).groups.map((g) => g.id)).toEqual(["brand", "theme"]);
  });
});
