/**
 * Contrast regression for the semantic color map.
 *
 * Every (brand × neutral × tint strength × mode) combination is resolved
 * through the public path (`getNeutralRamp` → `resolveSemanticColors`) and each
 * role pair is held to its WCAG floor. No browser needed: the map plus the
 * ramps decide it.
 *
 * Text roles and links are measured against the HARDEST of the three surfaces.
 * That is `surface-secondary` in both modes: the muted fill under code blocks,
 * table headers and Kbd, one step toward the text colour from the cards — the
 * darkest surface in light mode and the lightest in dark mode.
 */

import { describe, it, expect } from "vitest";
import { contrastRatio, relativeLuminance } from "./contrast.js";
import { getCoreFamily } from "./families.js";
import {
  DEFAULT_NEUTRAL_TINT,
  MAX_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  getNeutralRamp,
} from "./neutralGeneration.js";
import { BRAND_FAMILY_NAMES, NEUTRAL_FAMILY_NAMES } from "./coreColors.js";
import { resolveSemanticColors } from "./semanticResolve.js";

const MODES = ["light", "dark"] as const;
const BEDS = ["--color-surface-base", "--color-surface-primary", "--color-surface-secondary"];
const STRENGTHS = [MIN_NEUTRAL_TINT, DEFAULT_NEUTRAL_TINT, MAX_NEUTRAL_TINT];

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
          for (const strength of STRENGTHS) {
            const vars = resolveSemanticColors(mode, {
              brandRamp: getCoreFamily(brand),
              neutralRamp: getNeutralRamp(neutral, strength),
            });
            checked++;
            for (const [fg, bgs, min] of PAIRS) {
              const ratio = Math.min(...bgs.map((bg) => contrastRatio(vars[fg]!, vars[bg]!)));
              if (ratio < min) {
                failures.push(
                  `${mode} ${brand}/${neutral}@${strength} ${fg} ${ratio.toFixed(2)}:1 < ${min}`,
                );
              }
            }
          }
        }
      }
    }
    expect(checked).toBe(
      BRAND_FAMILY_NAMES.length * NEUTRAL_FAMILY_NAMES.length * STRENGTHS.length * 2,
    );
    expect(failures, `${failures.length} failing pairs:\n${failures.join("\n")}`).toEqual([]);
  });
});

/**
 * The status fills in dark mode, which don't follow the brand.
 *
 * A solid Tag draws `--color-content-light` on its status fill, so each fill
 * holds 4.5:1 under it. (Light mode's success, caution and info-secondary
 * fills are a known gap, recorded in Tag.css.) Caution's solid fill is its own
 * token, a step darker than `--color-status-caution`, because that one is also
 * drawn straight on the surfaces (Toast's warning icon and border, Avatar's
 * away dot), where a graphic needs 3:1 and the darker step would not have it.
 */
describe("status fills in dark mode", () => {
  const SOLID_FILLS = [
    "--color-status-success",
    "--color-status-info",
    "--color-status-info-secondary",
    "--color-status-caution-solid",
    "--color-status-error",
  ];

  it("hold 4.5:1 under the solid Tag's label, and caution 3:1 on every surface", () => {
    const failures: string[] = [];
    for (const neutral of NEUTRAL_FAMILY_NAMES) {
      for (const strength of STRENGTHS) {
        const vars = resolveSemanticColors("dark", {
          brandRamp: getCoreFamily(BRAND_FAMILY_NAMES[0]!),
          neutralRamp: getNeutralRamp(neutral, strength),
        });
        for (const fill of SOLID_FILLS) {
          const ratio = contrastRatio(vars["--color-content-light"]!, vars[fill]!);
          if (!(ratio >= 4.5)) failures.push(`${fill} ${ratio.toFixed(2)}:1 under the label`);
        }
        for (const bed of BEDS) {
          const ratio = contrastRatio(vars["--color-status-caution"]!, vars[bed]!);
          if (!(ratio >= 3))
            failures.push(`${neutral}@${strength} caution on ${bed} ${ratio.toFixed(2)}:1`);
        }
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
});

/**
 * The surface ladder, held to shadcn/ui's contrast (its neutral theme, v4).
 *
 * Dark: page → card is 1.10:1 (L 0.145 → 0.205) and card → muted is 1.19:1
 * (→ 0.269); ours is base 2300 → primary 2200 → secondary 2100. Light: shadcn's
 * inset layout, a faint page (sidebar L 0.985) under white cards with a muted
 * fill a step darker; ours is base 200 → primary 100, secondary 300.
 *
 * Every neutral ramp holds grey's per-step lightness, so the ladder must come
 * out the same for every neutral and every tint strength.
 */
describe("surface ladder", () => {
  const LADDER = {
    dark: { basePrimary: [1.08, 1.13], primarySecondary: [1.15, 1.21] },
    light: { basePrimary: [1.03, 1.08], primarySecondary: [1.09, 1.15] },
  } as const;

  it("keeps base, primary and secondary in shadcn's contrast bands for every neutral", () => {
    const failures: string[] = [];
    for (const mode of MODES) {
      for (const neutral of NEUTRAL_FAMILY_NAMES) {
        for (const strength of STRENGTHS) {
          const vars = resolveSemanticColors(mode, {
            brandRamp: getCoreFamily("mars"),
            neutralRamp: getNeutralRamp(neutral, strength),
          });
          const base = vars["--color-surface-base"]!;
          const primary = vars["--color-surface-primary"]!;
          const secondary = vars["--color-surface-secondary"]!;
          const tag = `${mode} ${neutral}@${strength}`;

          // Order: dark lifts toward the text colour (base < primary < secondary);
          // light puts the white card on top (secondary < base < primary).
          const [lb, lp, ls] = [base, primary, secondary].map(relativeLuminance) as [
            number,
            number,
            number,
          ];
          const ordered = mode === "dark" ? lb < lp && lp < ls : ls < lb && lb < lp;
          if (!ordered) failures.push(`${tag} out of order`);

          const bands = LADDER[mode];
          const bp = contrastRatio(base, primary);
          const ps = contrastRatio(primary, secondary);
          if (bp < bands.basePrimary[0] || bp > bands.basePrimary[1]) {
            failures.push(`${tag} base→primary ${bp.toFixed(3)}:1`);
          }
          if (ps < bands.primarySecondary[0] || ps > bands.primarySecondary[1]) {
            failures.push(`${tag} primary→secondary ${ps.toFixed(3)}:1`);
          }
        }
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
});
