/**
 * Contrast regression for the semantic color map.
 *
 * Every (brand × neutral × mode) combination is resolved through the public
 * path (`getCoreFamily` → `resolveSemanticColors`) and each role pair is held
 * to its WCAG floor. No browser needed: the map plus the ramps decide it.
 *
 * Text roles and links are measured against the HARDER of the two surfaces —
 * cards and section beds sit on `surface-secondary`, which in dark mode is a
 * step lighter than the page, and that is where most captions actually live.
 */

import { describe, it, expect } from "vitest";
import { contrastRatio } from "./contrast.js";
import { getCoreFamily } from "./families.js";
import { BRAND_FAMILY_NAMES, NEUTRAL_FAMILY_NAMES } from "./coreColors.js";
import { resolveSemanticColors } from "./semanticResolve.js";

const MODES = ["light", "dark"] as const;
const BEDS = ["--color-surface-primary", "--color-surface-secondary"];

/** [foreground, backgrounds, minimum ratio] */
const PAIRS: Array<[string, string[], number]> = [
  ["--color-content-primary", BEDS, 4.5],
  ["--color-content-secondary", BEDS, 4.5],
  ["--color-content-tertiary", BEDS, 4.5],
  ["--color-content-placeholder", BEDS, 4.5],
  // The outline button at rest: label and border in this color on the surface.
  ["--color-interactive-tertiary-default", BEDS, 4.5],
  // The outline button on hover and press: these two are FILLS, with
  // `--color-content-light` drawn on them (Button.css). They used to be checked
  // as text on the surfaces instead, which is how utils 4.0.0 walked them
  // lighter in dark mode and left every dark brand failing, down to 1.22:1.
  [
    "--color-content-light",
    ["--color-interactive-tertiary-hover", "--color-interactive-tertiary-active"],
    4.5,
  ],
  // The label on every primary fill: Button, Toggle, Pagination, Chip, the
  // date pickers, and the selected Navigation item, SegmentedControl pill and
  // current Steps indicator.
  [
    "--color-interactive-contents",
    [
      "--color-interactive-primary-default",
      "--color-interactive-primary-hover",
      "--color-interactive-primary-active",
    ],
    4.5,
  ],
  ["--color-interactive-focus", BEDS, 3],
  // Charts. Slot 1 is every single-series chart's colour, so it holds the 3:1
  // a graphic needs on its own; slots 2-8 lean on the legend and the table view
  // for relief (chartPalette.test.ts). "Other" follows the neutral, so it is
  // checked across every neutral here.
  ["--color-chart-1", BEDS, 3],
  ["--color-chart-other", BEDS, 3],
];
// `--color-border-primary` is deliberately absent: it draws decorative dividers
// (cards, tabs, menus) at ~1.3–1.5:1, and WCAG 1.4.11 only requires 3:1 for a
// boundary that is the sole way to identify a control. Decided 2026-09-25.

describe("semantic contrast across every brand × neutral × mode", () => {
  it("clears every WCAG floor", () => {
    const failures: string[] = [];
    let checked = 0;
    for (const mode of MODES) {
      for (const brand of BRAND_FAMILY_NAMES) {
        for (const neutral of NEUTRAL_FAMILY_NAMES) {
          const vars = resolveSemanticColors(mode, {
            brandRamp: getCoreFamily(brand),
            neutralRamp: getCoreFamily(neutral),
          });
          checked++;
          for (const [fg, bgs, min] of PAIRS) {
            const ratio = Math.min(...bgs.map((bg) => contrastRatio(vars[fg]!, vars[bg]!)));
            if (ratio < min) {
              failures.push(`${mode} ${brand}/${neutral} ${fg} ${ratio.toFixed(2)}:1 < ${min}`);
            }
          }
        }
      }
    }
    expect(checked).toBe(BRAND_FAMILY_NAMES.length * NEUTRAL_FAMILY_NAMES.length * 2);
    expect(failures, `${failures.length} failing pairs:\n${failures.join("\n")}`).toEqual([]);
  });
});
