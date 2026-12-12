/**
 * The site's live brand as a stylesheet, one block per mode.
 *
 * The brand used to be written inline on `<html>`. An inline value is inherited
 * by everything below it, including an inverse section (`data-tone="inverse"`)
 * and an island that sets its own `data-theme`: both re-declare the brand
 * tokens from the shipped `[data-theme]` blocks, so they fell back to the
 * default orange. Per-mode blocks under `modeOverrideSelector` reach them too,
 * and outweigh every block in `variables.css` whatever the order.
 */

import { modeOverrideSelector, type ColorMode } from "@ui-organized/tokens";
import { CHART_BRAND_TOKENS, getCoreFamily, resolveSemanticColors } from "@ui-organized/utils";
import { getBrandOption } from "./brandOptions";

/** The neutral family that drives surfaces, borders, and text. */
export const NEUTRAL_FAMILY = "grey";

/**
 * The only semantic tokens the brand hue drives (per `semanticColorMap`): the
 * primary and tertiary interactive roles, and the chart colours (slot 1 is the
 * brand and the rest are chosen for it). Everything else is neutral/status and
 * is left to the shipped `[data-theme]` cascade so its alpha is preserved.
 */
export const BRAND_TOKEN_KEYS = [
  "--color-interactive-primary-default",
  "--color-interactive-primary-hover",
  "--color-interactive-primary-active",
  "--color-interactive-primary-selected",
  "--color-interactive-tertiary-default",
  "--color-interactive-tertiary-hover",
  "--color-interactive-tertiary-active",
  "--color-interactive-tertiary-selected",
  // Derived from the primary fill: near-black on light brands, so it must follow the brand.
  "--color-interactive-contents",
  "--brand",
  ...CHART_BRAND_TOKENS,
] as const;

const MODES: readonly ColorMode[] = ["light", "dark"];

/** `--name → value` for the brand tokens of `brand` in `mode`, plus `--site-orange`. */
export function siteBrandVars(brand: string, mode: ColorMode): Record<string, string> {
  const option = getBrandOption(brand);
  const vars = resolveSemanticColors(mode, {
    brandRamp: getCoreFamily(option.name),
    neutralRamp: getCoreFamily(NEUTRAL_FAMILY),
    brandShade: option.shade,
  });
  const out: Record<string, string> = {};
  for (const key of BRAND_TOKEN_KEYS) {
    const value = vars[key];
    if (value) out[key] = value;
  }
  // Marketing accent → brand primary, so site sections follow the brand.
  out["--site-orange"] = vars["--color-interactive-primary-default"] ?? option.hex;
  return out;
}

/** The stylesheet for `brand`: both modes, each under `modeOverrideSelector`. */
export function siteBrandCss(brand: string): string {
  return MODES.map((mode) => {
    const body = Object.entries(siteBrandVars(brand, mode))
      .map(([name, value]) => `  ${name}: ${value};`)
      .join("\n");
    return `${modeOverrideSelector(mode)} {\n${body}\n}`;
  }).join("\n\n");
}
