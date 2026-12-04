/**
 * Writing direction: what flips under `dir="rtl"` beyond the stylesheets.
 *
 * The component CSS is written in logical properties (`padding-inline-start`,
 * `inset-inline-end`, `text-align: start`), so its layout follows the page's
 * direction with nothing to configure. Two things CSS cannot decide alone live
 * here, shared by all four libraries:
 *
 * - **Which glyphs mirror.** A chevron that means "next" points the way the line
 *   reads, so it flips; a play triangle, a download arrow or a clock does not.
 *   Each library's `Icon` adds `icon--mirror` to these, and `Icon.css` flips
 *   that class under `:dir(rtl)`.
 * - **Which way an arrow key moves.** ArrowRight is "next" in a left-to-right
 *   page and "previous" in a right-to-left one, for anything laid out along the
 *   line: tabs, a slider, a carousel, a toggle group.
 */

import type { SystemGlyph } from "./icons/systemGlyphs.js";

export type Direction = "ltr" | "rtl";

/**
 * The components' own glyphs that point along the line, and so mirror under
 * `dir="rtl"`: the chevrons (previous, next, breadcrumb separators), undo (a
 * step back along the line) and list (its bullets sit at the line's start).
 * Rotation glyphs (`refresh`, `rotate-ccw`) keep their turn, and up/down or
 * media glyphs have no reading direction.
 */
export const MIRRORED_GLYPHS: ReadonlySet<SystemGlyph> = new Set<SystemGlyph>([
  "chevron-left",
  "chevron-right",
  "undo",
  "list",
]);

/**
 * The scripts written right to left. This is the set Ark (through zag's
 * `isRTL`) reads a locale's direction from.
 */
const RTL_SCRIPTS: ReadonlySet<string> = new Set([
  "Adlm",
  "Arab",
  "Armi",
  "Avst",
  "Hebr",
  "Mand",
  "Mend",
  "Nkoo",
  "Rohg",
  "Samr",
  "Syrc",
  "Thaa",
]);

/** The direction a locale's script is written in: `ar` and `he` are rtl, `en` and `ar-Latn` ltr. */
export function localeDirection(locale: string): Direction {
  return RTL_SCRIPTS.has(new Intl.Locale(locale).maximize().script ?? "") ? "rtl" : "ltr";
}

/**
 * `locale`, written in a script of direction `dir`.
 *
 * Ark has no setting for direction: every machine reads it from the locale.
 * So a direction that differs from the locale's own is passed on as the same
 * language and region in another script (`en-US` becomes `en-Arab-US`, `ar`
 * becomes `ar-Latn`), which Ark reads as `dir` and `Intl` formats as the
 * language it already was. A locale already in that direction is returned
 * as it is.
 */
export function localeForDirection(locale: string, dir: Direction): string {
  if (localeDirection(locale) === dir) return locale;
  return new Intl.Locale(locale, { script: dir === "rtl" ? "Arab" : "Latn" }).toString();
}

/** Whether a glyph flips under `dir="rtl"`. */
export function isMirroredGlyph(glyph: SystemGlyph | undefined): boolean {
  return glyph !== undefined && MIRRORED_GLYPHS.has(glyph);
}

/** The class `Icon` adds to a mirrored glyph; `Icon.css` flips it under `:dir(rtl)`. */
export const ICON_MIRROR_CLASS = "icon--mirror";

/**
 * Which way an arrow key moves through something laid out along the line:
 * 1 is forward (the next tab, a higher value), -1 back, 0 not an arrow on this
 * axis. Left and right swap under `dir="rtl"`; up and down never do.
 *
 * `orientation` says which arrows count: a horizontal list answers to Left and
 * Right only, a vertical one to Up and Down only, and "both" (a grid, a slider)
 * to all four.
 */
export function arrowStep(
  key: string,
  dir: Direction = "ltr",
  orientation: "horizontal" | "vertical" | "both" = "horizontal",
): -1 | 0 | 1 {
  const inline = orientation !== "vertical";
  const block = orientation !== "horizontal";
  const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  if (inline && key === forward) return 1;
  if (inline && key === back) return -1;
  if (block && key === "ArrowDown") return 1;
  if (block && key === "ArrowUp") return -1;
  return 0;
}

/**
 * The key a press stands for in a left-to-right page: under `dir="rtl"`,
 * ArrowLeft and ArrowRight swap, and every other key is itself. A key handler
 * written for left to right can switch on this and read correctly both ways.
 *
 * This is zag's `getEventKey`, which the Ark-based libraries already follow;
 * the Angular engines use it so that each component swaps exactly where its Ark
 * twin does. (Some don't: zag's toggle group never swaps, so Angular's doesn't.)
 */
export function logicalKey(key: string, dir: Direction = "ltr"): string {
  if (dir !== "rtl") return key;
  if (key === "ArrowLeft") return "ArrowRight";
  if (key === "ArrowRight") return "ArrowLeft";
  return key;
}
