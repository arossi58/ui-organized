/**
 * The Theme Builder's pre-made themes, as the two tools outside the site carry
 * them, exported by the Export tab's own builders, so picking Soft in Figma or
 * on the command line gives what picking Soft here and exporting it would:
 *
 * - `packages/cli/themes/<id>/`, the whole bundle, for `uiorg theme soft` and
 *   `uiorg create --theme soft`; `index.json` lists them.
 * - `tooling/figma-plugin/src/presets.json`, each theme.json with what its card
 *   is drawn with. The plugin is offline.
 *
 * Neither derives themes, so they ship written out. This compares them with a
 * fresh export and fails when they drift. With `REGENERATE_THEME_PRESETS=1`
 * (`pnpm generate:theme-presets` at the root) it rewrites them instead.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BUILDERS } from "../src/tools/theme-builder/hooks/useExport";
import { deriveTheme } from "../src/tools/theme-builder/state/deriveTheme";
import { THEME_PRESETS } from "../src/tools/theme-builder/state/presets";
import {
  INITIAL_INPUTS,
  baseState,
  useBuilderStore,
} from "../src/tools/theme-builder/state/themeState";
import { BUNDLE_FILES } from "../src/tools/theme-builder/utils/bundle";
import { computeAllPreviewVars } from "../src/tools/theme-builder/utils/semanticMapping";

const REGENERATE = process.env.REGENERATE_THEME_PRESETS === "1";
const PLUGIN_FILE = fileURLToPath(
  new URL("../../../tooling/figma-plugin/src/presets.json", import.meta.url),
);
const CLI_THEMES = fileURLToPath(new URL("../../../packages/cli/themes/", import.meta.url));

/** Each preset's bundle: file name to contents, as the Export tab writes them. */
const EXPORTS = THEME_PRESETS.map((preset) => {
  const undo = useBuilderStore.getState().applyPreset(preset);
  const state = baseState(useBuilderStore.getState());
  const files = new Map(BUNDLE_FILES.map(({ name }) => [name as string, BUILDERS[name](state)]));
  undo();
  return { preset, files };
});

/** What the plugin's card for a theme is drawn with (its `ui.css`, `.preset__sample`). */
const SAMPLE_VARS = [
  "--color-surface-base",
  "--color-surface-primary",
  "--color-content-primary",
  "--color-border-primary",
  "--color-interactive-primary-default",
  "--color-interactive-contents",
  "--color-interactive-tertiary-default",
  "--color-shadow",
  "--shadow-x",
  "--shadow-y",
  "--shadow-blur",
  "--border-width",
  "--radius-popup",
  "--radius-interactive",
  "--control-height-sm",
  "--Button-Small-horizontal",
  "--type-font-heading",
  "--type-font-body",
  "--type-weight-heading-strong",
  "--type-weight-body-emphasis",
];

function pluginPresets(): string {
  const presets = EXPORTS.map(({ preset, files }) => {
    const theme = JSON.parse(files.get("theme.json")!) as unknown;
    const derived = deriveTheme({ ...INITIAL_INPUTS, ...preset.inputs });
    const sample = (mode: "light" | "dark") => {
      const vars: Record<string, string> = computeAllPreviewVars({
        ...derived,
        shape: derived,
        colorOverrides: derived.colorOverrides[mode],
        mode,
      });
      return Object.fromEntries(
        SAMPLE_VARS.map((name) => {
          const value = vars[name];
          if (value === undefined) throw new Error(`${preset.id} has no ${name}`);
          // The plugin can't load a web font, so a serif needs a serif to fall back to.
          return [name, value.replace("'Lora', sans-serif", "'Lora', Georgia, serif")];
        }),
      );
    };
    const { id, name, description } = preset;
    return {
      id,
      name,
      description,
      sample: { light: sample("light"), dark: sample("dark") },
      theme,
    };
  });
  return `${JSON.stringify(presets, null, 1)}\n`;
}

/** Compares a generated file with what it should hold, or rewrites it. */
function matches(path: string, expected: string, shown: string) {
  if (REGENERATE) writeFileSync(path, expected);
  expect(
    readFileSync(path, "utf8") === expected,
    `${shown} differs from the builder's presets. Run \`pnpm generate:theme-presets\`.`,
  ).toBe(true);
}

it("the Figma plugin's pre-made themes are the builder's", () => {
  matches(PLUGIN_FILE, pluginPresets(), "tooling/figma-plugin/src/presets.json");
});

describe("the CLI's pre-made themes are the builder's", () => {
  if (REGENERATE) {
    rmSync(CLI_THEMES, { recursive: true, force: true });
    for (const { preset } of EXPORTS) mkdirSync(`${CLI_THEMES}${preset.id}`, { recursive: true });
  }

  it("index.json", () => {
    const index = THEME_PRESETS.map(({ id, name, description }) => ({ id, name, description }));
    matches(
      `${CLI_THEMES}index.json`,
      `${JSON.stringify(index, null, 2)}\n`,
      "packages/cli/themes/index.json",
    );
    expect(readdirSync(CLI_THEMES).sort()).toEqual(
      [...THEME_PRESETS.map(({ id }) => id), "index.json"].sort(),
    );
  });

  for (const { preset, files } of EXPORTS) {
    it(preset.id, () => {
      for (const [name, contents] of files) {
        matches(
          `${CLI_THEMES}${preset.id}/${name}`,
          contents,
          `packages/cli/themes/${preset.id}/${name}`,
        );
      }
    });
  }
});
