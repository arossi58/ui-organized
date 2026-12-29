import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The Theme Builder's pre-made themes, by name: `uiorg theme soft`,
 * `uiorg create --theme soft`.
 *
 * Each is a folder in `themes/`, shipped beside `dist/`, holding what the
 * builder's Export tab writes for it. So a name stands for a bundle, and
 * everything past `loadBundle` treats the two the same. `themes/` is written by
 * `pnpm generate:theme-presets` from the builder's own definitions: never edit
 * it by hand.
 */

export interface ThemePreset {
  /** What to type. */
  id: string;
  name: string;
  description: string;
}

/** One level up from both `src/` (the tests) and `dist/`. */
const ROOT = fileURLToPath(new URL("../themes/", import.meta.url));

let presets: ThemePreset[] | undefined;

export function themePresets(): ThemePreset[] {
  presets ??= JSON.parse(readFileSync(join(ROOT, "index.json"), "utf8")) as ThemePreset[];
  return presets;
}

export function presetDir(preset: ThemePreset): string {
  return join(ROOT, preset.id);
}

/**
 * The pre-made theme `source` names, if it names one. A zip or theme folder of
 * the same name wins, as it did before there were names to clash with; a folder
 * that only happens to be called `default` or `compact` doesn't.
 */
export function findPreset(source: string): ThemePreset | undefined {
  const preset = themePresets().find(({ id }) => id === source.trim().toLowerCase());
  if (!preset) return undefined;
  const path = statSync(source, { throwIfNoEntry: false });
  const isBundle =
    path?.isFile() ||
    (path?.isDirectory() && statSync(join(source, "theme.css"), { throwIfNoEntry: false }));
  return isBundle ? undefined : preset;
}

/** "default, soft, sharp, brutalist, compact, ink", for messages. */
export function presetNames(): string {
  return themePresets()
    .map(({ id }) => id)
    .join(", ");
}

/** One line per theme, the names lined up, for `uiorg theme list` and `create`'s question. */
export function presetLines(label: (preset: ThemePreset, index: number) => string): string[] {
  const labels = themePresets().map(label);
  const width = Math.max(...labels.map((text) => text.length));
  return themePresets().map(({ description }, i) => `${labels[i]!.padEnd(width)}  ${description}`);
}

/** The theme an answer to that question picks: its number, its name, or Enter for the first. */
export function pickPreset(answer: string): ThemePreset | undefined {
  const text = answer.trim().toLowerCase();
  if (!text) return themePresets()[0];
  return themePresets()[Number(text) - 1] ?? themePresets().find(({ id }) => id === text);
}
