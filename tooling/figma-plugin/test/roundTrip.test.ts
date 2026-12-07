/**
 * Import → Figma → export, through an in-memory Figma. The fixture is a real
 * Theme Builder export (Kitchen Sink Teal: custom fonts, stroke-adjusted icons,
 * Follow OS); the themes with modes are made from it as `uiorg theme merge`
 * makes them.
 */

import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  filterDocument,
  mergeThemeDocuments,
  readDocumentModes,
  readThemeDocument,
} from "@ui-organized/tokens/theme-document";
import { modeCounts } from "../src/collections";
import { META_KEY, exportTheme } from "../src/exportTheme";
import { importTheme } from "../src/importTheme";
import { planImport } from "../src/planImport";
import { MODES_KEY } from "../src/reconcileModes";
import { FakeFigma } from "./fakeFigma";

type Doc = Record<string, any>;

const KITCHEN_SINK: Doc = JSON.parse(
  readFileSync(new URL("./fixtures/kitchen-sink.theme.json", import.meta.url), "utf8"),
);
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Kitchen Sink with another brand ramp, heading font and radius. */
function variant(ramp: string, heading: string, radius: string): Doc {
  const doc = clone(KITCHEN_SINK);
  doc.primitive.color.brand = clone(doc.primitive.color[ramp]);
  doc.type.font.heading.$value = heading;
  doc["border-radius"]["01"].$value = radius;
  const ext = doc.$extensions["com.ui-organized.theme-builder"];
  ext.fonts.heading.family = heading;
  return doc;
}

/** Teal and Violet as modes of a Brand group, by Light and Dark. */
function brands(...extra: Array<[string, Doc]>): Doc {
  return mergeThemeDocuments(
    [
      { doc: KITCHEN_SINK, modeId: "teal", name: "Teal" },
      { doc: variant("violet", "Fraunces", "2px"), modeId: "violet", name: "Violet" },
      ...extra.map(([name, doc]) => ({ doc, modeId: name.toLowerCase(), name })),
    ],
    { group: { id: "brand", name: "Brand" }, themeName: "Kitchen Sink" },
  ).doc;
}

const exported = async (): Promise<{ doc: Doc; warnings: string[] }> => {
  const { json, warnings } = await exportTheme();
  return { doc: JSON.parse(json), warnings };
};

let figma: FakeFigma;
beforeEach(() => {
  figma = new FakeFigma().install();
});

describe("a Light/Dark theme", () => {
  it("imports Semantic as Light and Dark, and everything else as one mode", async () => {
    const report = await importTheme(KITCHEN_SINK);
    expect(figma.modeNames("Primitives")).toEqual(["Value"]);
    expect(figma.modeNames("Semantic")).toEqual(["Light", "Dark"]);
    expect(figma.modeNames("Scale")).toEqual(["Value"]);
    expect(figma.modeNames("Typography")).toEqual(["Value"]);
    expect(figma.modeNames("Icons")).toEqual(["Value"]);
    expect(report.warnings).toEqual([]);
  });

  it("imports the layout constants", async () => {
    await importTheme(KITCHEN_SINK);
    expect(figma.value("Scale", "dimension/01", "Value")).toBe(40);
  });

  it("exports the theme it imported", async () => {
    await importTheme(KITCHEN_SINK);
    const { doc, warnings } = await exported();
    expect(warnings).toEqual([]);
    expect(doc).toEqual(KITCHEN_SINK);
  });

  it("changes nothing when imported again", async () => {
    await importTheme(KITCHEN_SINK);
    const ids = figma.collection("Semantic")!.modes.map((m) => m.modeId);
    const plan = await planImport(KITCHEN_SINK);
    expect(plan.counts).toMatchObject({ add: 0, update: 0 });
    expect(
      plan.collections.every((c) => !c.added.length && !c.renamed.length && !c.extra.length),
    ).toBe(true);
    await importTheme(KITCHEN_SINK);
    expect(figma.collection("Semantic")!.modes.map((m) => m.modeId)).toEqual(ids);
  });

  it("exports a file the plugin imported before it kept records, by its mode names", async () => {
    await importTheme(KITCHEN_SINK);
    for (const c of figma.collections) c.setPluginData(MODES_KEY, "");
    figma.api.root.setPluginData(META_KEY, "");
    const { doc, warnings } = await exported();
    expect(warnings.join("\n")).toMatch(/No builder metadata/);
    expect(doc.color.light).toEqual(KITCHEN_SINK.color.light);
    expect(doc.color.dark).toEqual(KITCHEN_SINK.color.dark);
    expect(doc.type).toEqual(KITCHEN_SINK.type);
  });

  it("exports a value edited in Figma", async () => {
    await importTheme(KITCHEN_SINK);
    const space = figma.variables.find((v) => v.name === "spacing/space-03")!;
    space.setValueForMode(figma.collection("Scale")!.defaultModeId, 17);
    const { doc } = await exported();
    expect(doc.spacing["space-03"].$value).toBe("17px");
  });
});

describe("a Brand × Color theme", () => {
  it("imports each collection with a mode per combination it varies by", async () => {
    await importTheme(brands());
    expect(figma.modeNames("Semantic")).toEqual([
      "Teal · Light",
      "Teal · Dark",
      "Violet · Light",
      "Violet · Dark",
    ]);
    expect(figma.modeNames("Typography")).toEqual(["Teal", "Violet"]);
    expect(figma.modeNames("Scale")).toEqual(["Teal", "Violet"]);
    expect(figma.modeNames("Primitives")).toEqual(["Value"]);
    expect(figma.value("Typography", "font/heading", "Violet")).toBe("Fraunces");
    expect(figma.value("Typography", "font/heading", "Teal")).toBe("Oswald");
  });

  it("aliases each brand's colours to its own ramp", async () => {
    await importTheme(brands());
    const target = (mode: string) => {
      const alias = figma.value("Semantic", "interactive/primary-default", mode) as
        | { id: string }
        | undefined;
      return figma.variables.find((v) => v.id === alias?.id)?.name;
    };
    expect(target("Teal · Light")).toMatch(/^brand\//);
    expect(target("Violet · Light")).toMatch(/^brand-violet\//);
  });

  it("exports the theme it imported", async () => {
    const theme = brands();
    await importTheme(theme);
    const { doc, warnings } = await exported();
    expect(warnings).toEqual([]);
    expect(doc).toEqual(theme);
  });

  it("changes nothing when imported again", async () => {
    const theme = brands();
    await importTheme(theme);
    const plan = await planImport(theme);
    expect(plan.counts).toMatchObject({ add: 0, update: 0 });
    expect(
      plan.collections.every((c) => !c.added.length && !c.renamed.length && !c.extra.length),
    ).toBe(true);
  });

  it("keeps the Light and Dark modes' ids when Semantic gains the Brand group", async () => {
    await importTheme(KITCHEN_SINK);
    const before = Object.fromEntries(
      figma.collection("Semantic")!.modes.map((m) => [m.name, m.modeId]),
    );
    const typography = figma.collection("Typography")!.defaultModeId;

    const plan = await planImport(brands());
    const semantic = plan.collections.find((c) => c.name === "Semantic")!;
    expect(semantic.renamed).toEqual([
      ["Light", "Teal · Light"],
      ["Dark", "Teal · Dark"],
    ]);
    expect(semantic.added).toEqual(["Violet · Light", "Violet · Dark"]);

    await importTheme(brands());
    const after = Object.fromEntries(
      figma.collection("Semantic")!.modes.map((m) => [m.name, m.modeId]),
    );
    expect(after["Teal · Light"]).toBe(before.Light);
    expect(after["Teal · Dark"]).toBe(before.Dark);
    expect(figma.collection("Typography")!.modes[0]).toEqual({ modeId: typography, name: "Teal" });
  });

  it("counts the Figma modes a choice of modes makes, for the picker", () => {
    expect(modeCounts(brands())).toEqual({ Semantic: 4, Scale: 2, Typography: 2 });
    expect(modeCounts(brands(), { brand: ["teal"] })).toEqual({
      Semantic: 2,
      Scale: 1,
      Typography: 1,
    });
    expect(modeCounts(KITCHEN_SINK)).toEqual({ Semantic: 2, Scale: 1, Typography: 1 });
  });

  it("imports only the modes picked", async () => {
    const theme = brands();
    const filter = { brand: ["violet"], theme: ["light", "dark"] };
    await importTheme(theme, { filter });
    expect(figma.modeNames("Semantic")).toEqual(["Light", "Dark"]);
    expect(figma.modeNames("Typography")).toEqual(["Value"]);
    expect(figma.value("Typography", "font/heading", "Value")).toBe("Fraunces");
    const { doc } = await exported();
    expect(doc).toEqual(filterDocument(theme, { filter }));
  });
});

describe("a plan's mode limit", () => {
  it("imports Light alone where a collection can have one mode, and doesn't write Dark over it", async () => {
    figma.modeLimit = 1;
    const report = await importTheme(KITCHEN_SINK);
    expect(figma.modeNames("Semantic")).toEqual(["Light"]);
    expect(report.collections.find((c) => c.name === "Semantic")).toMatchObject({
      modes: ["Light"],
      skipped: ["Dark"],
    });
    expect(report.warnings.join("\n")).toMatch(/Semantic: 1 of 2 modes.*Dark wasn't added/);

    const light = KITCHEN_SINK.color.light.surface.base.$value as string;
    const alias = figma.value("Semantic", "surface/base", "Light") as { id: string };
    const target = figma.variables.find((v) => v.id === alias.id)!.name;
    expect(`{primitive.color.${target.replace("/", ".")}}`).toBe(light);

    const { doc } = await exported();
    const { groups } = readDocumentModes(doc);
    expect(groups.map((g) => [g.id, g.modes.map((m) => m.id)])).toEqual([["theme", ["light"]]]);
    expect(() => readThemeDocument(doc)).not.toThrow();
  });

  it("imports the first combinations that fit, and exports the brands every collection has", async () => {
    figma.modeLimit = 4;
    const theme = brands(["Cerise", variant("cerise", "Lora", "4px")]);
    const report = await importTheme(theme);
    expect(figma.modeNames("Semantic")).toEqual([
      "Teal · Light",
      "Teal · Dark",
      "Violet · Light",
      "Violet · Dark",
    ]);
    expect(report.collections.find((c) => c.name === "Semantic")!.skipped).toEqual([
      "Cerise · Light",
      "Cerise · Dark",
    ]);
    expect(figma.modeNames("Typography")).toEqual(["Teal", "Violet", "Cerise"]);

    const { doc, warnings } = await exported();
    const brand = readDocumentModes(doc).groups.find((g) => g.id === "brand")!;
    expect(brand.modes.map((m) => m.id)).toEqual(["teal", "violet"]);
    expect(warnings).toContain(
      "Cerise isn't in every collection that varies by Brand, so it isn't exported.",
    );
    expect(() => readThemeDocument(doc)).not.toThrow();
  });
});

describe("a mode a designer adds", () => {
  it("exports as a new mode of the group its collection varies by", async () => {
    await importTheme(KITCHEN_SINK);
    const semantic = figma.collection("Semantic")!;
    const hc = semantic.addMode("High contrast");
    const text = figma.variables.find(
      (v) => v.variableCollectionId === semantic.id && v.name === "content/primary",
    )!;
    text.setValueForMode(hc, { r: 0, g: 0, b: 0, a: 1 });

    const { doc, warnings } = await exported();
    const color = readDocumentModes(doc).groups.find((g) => g.id === "theme")!;
    expect(color.modes.find((m) => m.id === "high-contrast")).toMatchObject({
      name: "High contrast",
      scheme: "light",
      contrast: "high",
    });
    expect(doc.color["high-contrast"].content.primary.$value).toBe("#000000");
    expect(warnings.join("\n")).toMatch(
      /"High contrast" in Semantic isn't one of the theme's modes/,
    );
    expect(() => readThemeDocument(doc)).not.toThrow();
  });
});
