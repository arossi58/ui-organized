/**
 * The Theme Builder's pre-made themes, so a file can start from one without a
 * theme.json from the website. `presets.json` is written by
 * `pnpm generate:theme-presets` from the builder's own definitions: never edit
 * it, change `apps/marketing/src/tools/theme-builder/state/presets.ts`.
 */

import presets from "./presets.json";

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  /** The CSS variables its card is drawn with, by color mode. */
  sample: { light: Record<string, string>; dark: Record<string, string> };
  /** The theme.json the builder exports for it. */
  theme: Record<string, unknown>;
}

export const THEME_PRESETS = presets as unknown as readonly ThemePreset[];
