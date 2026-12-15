/**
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
 *                  (Vue reserves `style`, so its prop is icon-style.)
 *   Angular        providers: [provideIconConfig(iconConfig)]
 *
 * The icon set itself is yours to install and register, once, at your app
 * entry. No library imports one, which keeps the sets you didn't choose out of
 * your bundle:
 *
 *   import "@ui-organized/<react|svelte|vue|angular>/icons/lucide";
 *
 * Then register the icons you use under lucide's own names; only what you
 * register reaches your bundle. `npx @ui-organized/cli theme` prints the exact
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
  library: "lucide",
  style: "outline",
  strokeAdjustment: true,
  baseSize: 24,
  baseStroke: 2,
};
