import type { BuilderInputKey, Mode } from "@ui-organized/tokens/theme-document";

/**
 * The settings a mode can change, as the panels name them, by the inputs each
 * writes. Picking a brand family writes four inputs, so counting inputs would
 * tell someone who changed one thing that they changed four.
 */
export const MODE_SETTINGS: ReadonlyArray<readonly [string, readonly BuilderInputKey[]]> = [
  ["brand color", ["brandMode", "brandFamily", "brandHex", "brandShade"]],
  ["neutral", ["neutralMode", "neutralFamily", "neutralHex", "neutralTint"]],
  ["contrast standard", ["contrastStandard"]],
  ["heading font", ["headingFamily", "headingWeights", "headingFontAvailable"]],
  ["body font", ["bodyFamily", "bodyWeights", "bodyFontAvailable"]],
  ["type scale", ["typeScaleMode", "typeScaleBase", "typeScaleRatio"]],
  ["line height", ["lineHeightMode", "headingLineHeight", "bodyLineHeight"]],
  ["radius", ["radiusBase"]],
  ["spacing", ["spacingBaseUnit"]],
  ["custom colors", ["colorOverrides"]],
  ["control shape", ["controlShape"]],
  ["control size", ["controlSize"]],
  ["popup radius", ["popupRadius"]],
  ["border width", ["borderWidth"]],
  ["shadow", ["shadowX", "shadowY", "shadowBlur"]],
];

/** The settings a mode sets for itself, in panel order. */
export function changedSettings(mode: Pick<Mode, "overrides">): string[] {
  const keys = new Set(Object.keys(mode.overrides ?? {}));
  return MODE_SETTINGS.filter(([, inputs]) => inputs.some((k) => keys.has(k))).map(
    ([name]) => name,
  );
}

/** "", "brand color", "brand color and spacing", or "3 settings". */
export function describeChanges(mode: Pick<Mode, "overrides">): string {
  const names = changedSettings(mode);
  if (names.length <= 2) return names.join(" and ");
  return `${names.length} settings`;
}
