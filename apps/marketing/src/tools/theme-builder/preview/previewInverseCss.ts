/**
 * The rules the preview needs beyond its inline variables.
 *
 * The preview is not a page: it carries the built theme as inline custom
 * properties on one element and sets no `data-theme`, so the inverse rules in
 * the shipped `variables.css` (which key on `<html>`'s mode) would hand an
 * inverse section the *site's* other mode, in the shipped palette. Two kinds of
 * rule put the built theme back, both scoped to the preview by id so they
 * outweigh every class and attribute rule in the shipped sheets:
 *
 *   #theme-builder-preview [data-tone="inverse"] → the other preview mode
 *   #theme-builder-preview [data-theme="light"]  → light, for an island such as
 *   #theme-builder-preview [data-theme="dark"]     the terminal CodeBlock
 *
 * Tone resolves against the preview mode, the preview's stand-in for `<html>`.
 */

import { oppositeMode, INVERSE_TONE, type ColorMode } from "@ui-organized/tokens";
import type { ColorOverrides } from "@ui-organized/tokens/theme-document";
import type { ColorRamp } from "@ui-organized/utils";
import { computeColorVars } from "../utils/semanticMapping";

/** The id of the themed preview element, which scopes every rule here. */
export const PREVIEW_ID = "theme-builder-preview";

export interface PreviewInverseParams {
  brandRamp: ColorRamp;
  neutralRamp: ColorRamp;
  brandShade: string;
  /** Colours picked by hand, for each mode. */
  colorOverrides?: ColorOverrides;
  /** The preview's own mode: inverse sections take the other one. */
  mode: ColorMode;
}

function rule(selector: string, mode: ColorMode, params: PreviewInverseParams): string {
  const vars = computeColorVars(
    params.brandRamp,
    params.neutralRamp,
    params.brandShade,
    mode,
    undefined,
    undefined,
    params.colorOverrides?.[mode],
  );
  const body = [`color-scheme: ${mode};`, ...Object.entries(vars).map(([k, v]) => `${k}: ${v};`)]
    .map((d) => `  ${d}`)
    .join("\n");
  return `${selector} {\n${body}\n}`;
}

export function previewInverseCss(params: PreviewInverseParams): string {
  const scope = `#${PREVIEW_ID}`;
  return [
    rule(`${scope} [data-theme="light"]`, "light", params),
    rule(`${scope} [data-theme="dark"]`, "dark", params),
    // Last, so an element that is both an island and inverse takes the tone.
    rule(`${scope} ${INVERSE_TONE}`, oppositeMode(params.mode), params),
  ].join("\n\n");
}
