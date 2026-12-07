/**
 * The CLI's theme-bundle fixtures, built by the Theme Builder's own code.
 *
 * `packages/cli/test/fixtures/` holds real exports, which the CLI's zip and
 * theme tests read. The first was exported by hand in July and kept by hand:
 * by November its `--z-index-popover` was 1000, under dialog's 1100, and
 * nothing noticed, because nothing compared it with the tokens. So this file
 * does both jobs:
 *
 * - Always: each fixture's layout constants must equal `globalConstantVars()`.
 *   A token change the fixtures predate fails here, rather than leaving the CLI
 *   tested against a theme no current export could produce.
 * - With `REGENERATE_CLI_FIXTURES=1` (`pnpm --filter @ui-organized/marketing
 *   fixtures:cli`): rebuild both zips from the fixture's own theme.json, with
 *   the Export tab's own builders and file list (`BUILDERS` in `useExport.ts`,
 *   `BUNDLE_FILES` in `bundle.ts`), so a file the tab adds reaches them too.
 *
 * Two archives, because the CLI's zip reader has two paths. JSZip's default,
 * STORE with the sizes in each local header, is what the Export tab downloads.
 * DEFLATE with data descriptors, where the sizes live only in the central
 * directory, is what streaming archivers (macOS's Compress among them) write
 * when someone re-zips the folder.
 *
 * A third, `multi-mode-theme.zip`, is a theme with mode groups: the fixture's
 * theme as a Teal brand and a Violet one, each in Light and Dark. The Export
 * tab can't write one yet, so it is the two brands' own exports merged by
 * `mergeThemeDocuments`, with the bundle files written by the same shared
 * module the CLI's `theme merge` uses. It has no README.md; the CLI doesn't
 * read one.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { globalConstantVars } from "@ui-organized/tokens";
import {
  fontsModuleSource,
  mergeThemeDocuments,
  readThemeDocument,
  themeDocumentToCss,
  themeFontsFromDocument,
  themeModelToCss,
} from "@ui-organized/tokens/theme-document";
import { BUILDERS } from "../src/tools/theme-builder/hooks/useExport";
import { useBuilderStore } from "../src/tools/theme-builder/state/themeState";
import { BUNDLE_FILES } from "../src/tools/theme-builder/utils/bundle";

const FIXTURES = fileURLToPath(new URL("../../../packages/cli/test/fixtures/", import.meta.url));
const STORED = `${FIXTURES}kitchen-sink-teal-theme.zip`;
const DEFLATED = `${FIXTURES}kitchen-sink-teal-theme-deflate.zip`;
const MULTI_MODE = `${FIXTURES}multi-mode-theme.zip`;

/**
 * Fixed, so regenerating unchanged content leaves the bytes unchanged. UTC
 * because JSZip writes the DOS timestamp from the UTC fields: a local date
 * would give each timezone different bytes.
 */
const DATE = new Date(Date.UTC(2026, 0, 1));

async function regenerate(): Promise<void> {
  const source = await JSZip.loadAsync(readFileSync(STORED));
  const themeJson = await source.file("theme.json")!.async("string");
  useBuilderStore.getState().loadFromThemeJson(JSON.parse(themeJson));
  const state = useBuilderStore.getState();

  const zip = new JSZip();
  for (const { name } of BUNDLE_FILES) zip.file(name, BUILDERS[name](state), { date: DATE });

  writeFileSync(STORED, await zip.generateAsync({ type: "nodebuffer" }));
  writeFileSync(
    DEFLATED,
    await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", streamFiles: true }),
  );
}

/** The fixture's theme as two brands, merged: Brand {teal, violet} × Color {light, dark}. */
async function regenerateMultiMode(): Promise<void> {
  const source = await JSZip.loadAsync(readFileSync(STORED));
  const store = useBuilderStore.getState();
  store.loadFromThemeJson(JSON.parse(await source.file("theme.json")!.async("string")));
  const teal = useBuilderStore.getState();
  const tealJson = JSON.parse(BUILDERS["theme.json"](teal));
  const icons = BUILDERS["icons.ts"](teal);

  // What a second brand's export differs in: its colour, a heading face and corners.
  store.setThemeName("Kitchen Sink Violet");
  store.setBrandFamily("violet");
  store.setHeadingFont(
    "Fraunces",
    { ...teal.headingWeights },
    [100, 200, 300, 400, 500, 600, 700, 800, 900],
  );
  store.setRadiusBase(2);
  const violetJson = JSON.parse(BUILDERS["theme.json"](useBuilderStore.getState()));

  const { doc } = mergeThemeDocuments(
    [
      { doc: tealJson, modeId: "teal", name: "Teal" },
      { doc: violetJson, modeId: "violet", name: "Violet" },
    ],
    { group: { id: "brand", name: "Brand" }, themeName: "Kitchen Sink" },
  );

  const zip = new JSZip();
  zip.file("theme.json", JSON.stringify(doc, null, 2) + "\n", { date: DATE });
  zip.file("theme.css", themeDocumentToCss(doc), { date: DATE });
  zip.file("icons.ts", icons, { date: DATE });
  zip.file("fonts.ts", fontsModuleSource(themeFontsFromDocument(doc)), { date: DATE });
  // Compressed: its stylesheet has a block per combination, and stored it is 150 KB.
  writeFileSync(
    MULTI_MODE,
    await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
  );
}

/** The `--z-index-*` and `--dimension-*` declarations a theme.css carries. */
function layoutConstants(css: string): Record<string, string> {
  return Object.fromEntries(
    [...css.matchAll(/(--(?:z-index|dimension)-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [
      m[1]!,
      m[2]!.trim(),
    ]),
  );
}

describe("CLI theme fixtures", () => {
  // Declared first: vitest runs a file's tests in order, so a regeneration run
  // checks what it just wrote.
  it.runIf(process.env.REGENERATE_CLI_FIXTURES)(
    "regenerate from the fixture's theme.json",
    async () => {
      await regenerate();
    },
  );

  it.runIf(process.env.REGENERATE_CLI_FIXTURES)("regenerate the multi-mode fixture", async () => {
    await regenerateMultiMode();
  });

  it.each([
    ["kitchen-sink-teal-theme.zip", STORED],
    ["kitchen-sink-teal-theme-deflate.zip", DEFLATED],
    ["multi-mode-theme.zip", MULTI_MODE],
  ])("%s carries the current layout constants", async (_name, path) => {
    const zip = await JSZip.loadAsync(readFileSync(path));
    const css = await zip.file("theme.css")!.async("string");
    expect(
      layoutConstants(css),
      "Stale fixture: run `pnpm --filter @ui-organized/marketing fixtures:cli`",
    ).toEqual(globalConstantVars());
  });

  it("multi-mode-theme.zip has mode groups, and its theme.css is its theme.json's", async () => {
    const zip = await JSZip.loadAsync(readFileSync(MULTI_MODE));
    const model = readThemeDocument(JSON.parse(await zip.file("theme.json")!.async("string")));
    expect(model.version).toBe(2);
    expect(model.groups.map((g) => `${g.id}: ${g.modes.map((m) => m.id).join(", ")}`)).toEqual([
      "brand: teal, violet",
      "theme: light, dark",
    ]);
    const css = await zip.file("theme.css")!.async("string");
    const body = (text: string) => text.replace(/^\/\*[\s\S]*?\*\/\s*/, "");
    expect(body(css)).toBe(themeModelToCss(model));
  });
});
