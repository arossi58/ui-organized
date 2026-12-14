/**
 * The export bundle's `icons.ts`: the theme's icon settings as a module that any
 * of the four libraries can import.
 *
 * It declares its own type instead of importing one. It used to say
 * `import type { IconConfig } from "@ui-organized/react"`, which made the file
 * React's: dropped into a Svelte, Vue or Angular app it failed svelte-check,
 * vue-tsc and `ng build`, so the CLI wrote it for React alone and printed
 * literal provider props for the rest, and a starter app could not take the
 * bundle as one folder.
 *
 * Shared by the Theme Builder, which writes the file, and the `uiorg` CLI, which
 * rewrites an older bundle's copy into this form on the way in.
 */

export type ThemeIconLibrary = "lucide" | "tabler" | "heroicons";
export type ThemeIconStyle = "outline" | "solid";

/** Every library's IconProvider settings, minus `icons` (a set is code, not a setting). */
export interface ThemeIconSettings {
  library: ThemeIconLibrary;
  style: ThemeIconStyle;
  strokeAdjustment: boolean;
  baseSize: number;
  baseStroke: number;
}

export const ICON_LIBRARIES: readonly ThemeIconLibrary[] = ["lucide", "tabler", "heroicons"];

/** The settings a provider falls back to; the same values as core's `DEFAULT_ICON_CONFIG`. */
export const DEFAULT_ICON_SETTINGS: ThemeIconSettings = {
  library: "lucide",
  style: "outline",
  strokeAdjustment: false,
  baseSize: 24,
  baseStroke: 2,
};

/**
 * The source of `icons.ts` for these settings.
 *
 * The annotation is deliberately not `as const`: literal types would make the
 * config unusable as state (a React `useState(iconConfig)`, an Angular signal)
 * that a settings panel later changes.
 */
export function iconsModuleSource(settings: ThemeIconSettings): string {
  const { library, style, strokeAdjustment, baseSize, baseStroke } = settings;
  return `/**
 * Icon configuration exported from the UI Organized Theme Builder.
 *
 * Icons are runtime configuration, not CSS. Give these settings to your
 * library's icon provider and every Icon below it inherits the library, style,
 * reference size and stroke scaling. This file imports nothing, so it works
 * unchanged with any of the four libraries:
 *
 *   React, Svelte  <IconProvider {...iconConfig}> … </IconProvider>
 *   Vue            <IconProvider
 *                    :library="iconConfig.library"
 *                    :icon-style="iconConfig.style"
 *                    :stroke-adjustment="iconConfig.strokeAdjustment"
 *                    :base-size="iconConfig.baseSize"
 *                    :base-stroke="iconConfig.baseStroke"
 *                  > … </IconProvider>
 *                  (Vue reserves \`style\`, so its prop is icon-style.)
 *   Angular        providers: [provideIconConfig(iconConfig)]
 *
 * The icon set itself is yours to install and register, once, at your app
 * entry. No library imports one, which keeps the sets you didn't choose out of
 * your bundle:
 *
 *   import "@ui-organized/<react|svelte|vue|angular>/icons/${library}";
 *
 * Then register the icons you use under ${library}'s own names; only what you
 * register reaches your bundle. \`npx @ui-organized/cli theme\` prints the exact
 * package and lines for your project.
 */

/** IconProvider's settings, declared here so this file depends on no one library. */
export interface ThemeIconConfig {
  library: "lucide" | "tabler" | "heroicons";
  style: "outline" | "solid";
  strokeAdjustment: boolean;
  baseSize: number;
  baseStroke: number;
}

export const iconConfig: ThemeIconConfig = {
  library: ${JSON.stringify(library)},
  style: ${JSON.stringify(style)},
  strokeAdjustment: ${strokeAdjustment},
  baseSize: ${baseSize},
  baseStroke: ${baseStroke},
};
`;
}

/** Whether an `icons.ts` source is already in the framework-neutral form. */
export function isNeutralIconsModule(source: string): boolean {
  return !/^import\b/m.test(source.replace(/\/\*[\s\S]*?\*\//g, ""));
}
