/** The pre-made themes, imported as the plugin's Import tab does. */

import { beforeEach, describe, expect, it } from "vitest";
import { exportTheme } from "../src/exportTheme";
import { importTheme } from "../src/importTheme";
import { planImport } from "../src/planImport";
import { THEME_PRESETS } from "../src/presets";
import { FakeFigma } from "./fakeFigma";

type Doc = Record<string, any>;

let figma: FakeFigma;
beforeEach(() => {
  figma = new FakeFigma().install();
});

const exported = async () => JSON.parse((await exportTheme()).json) as Doc;

describe("the pre-made themes", () => {
  it("are the builder's six", () => {
    expect(THEME_PRESETS.map((p) => p.name)).toEqual([
      "Default",
      "Soft",
      "Sharp",
      "Brutalist",
      "Compact",
      "Ink",
    ]);
  });

  for (const { name, theme } of THEME_PRESETS) {
    it(`${name} imports without a warning, and exports as it was`, async () => {
      expect((await planImport(theme)).warnings).toEqual([]);
      expect((await importTheme(theme)).warnings).toEqual([]);
      expect(figma.modeNames("Semantic")).toEqual(["Light", "Dark"]);
      expect(await exported()).toEqual(theme);
    });
  }

  it("replace one another completely, in the same variables", async () => {
    await importTheme(THEME_PRESETS[0]!.theme);
    const ids = new Map(figma.variables.map((v) => [v.name, v.id]));
    for (const from of THEME_PRESETS) {
      for (const to of THEME_PRESETS) {
        await importTheme(from.theme);
        await importTheme(to.theme);
        const doc = await exported();
        for (const part of ["color", "type", "spacing", "border-radius", "component", "$extensions"]) {
          expect(doc[part], `${from.name} to ${to.name}: ${part}`).toEqual((to.theme as Doc)[part]);
        }
        // Nothing of the last theme's is left to write.
        expect((await planImport(to.theme)).counts).toMatchObject({ add: 0, update: 0 });
      }
    }
    for (const [name, id] of ids) expect(figma.variables.some((v) => v.id === id), name).toBe(true);
  });
});
