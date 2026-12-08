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
import { contrastRatio, relativeLuminance, textContrast } from "./contrast.js";
import { getCoreFamily } from "./families.js";
import {
  DEFAULT_NEUTRAL_TINT,
  MAX_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  getNeutralRamp,
} from "./neutralGeneration.js";
import { BRAND_FAMILY_NAMES, CORE_STEPS, NEUTRAL_FAMILY_NAMES } from "./coreColors.js";
import { pickPrimaryLabel, resolveSemanticColors, resolveSemanticRefs } from "./semanticResolve.js";
import { CONTRAST_PAIRS, SURFACE_BEDS } from "./semanticContrastPairs.js";

const MODES = ["light", "dark"] as const;
const STRENGTHS = [MIN_NEUTRAL_TINT, DEFAULT_NEUTRAL_TINT, MAX_NEUTRAL_TINT];

/**
 * Every pair, with its floor at standard and at high contrast, lives in
 * `semanticContrastPairs.ts`, which the high-contrast pass walks by too.
 * `--color-border-primary` has no standard floor on purpose: it draws
 * decorative dividers (cards, tabs, menus) at ~1.3–1.5:1, and WCAG 1.4.11 only
 * requires 3:1 for a boundary that is the sole way to identify a control.
 * Decided 2026-09-25.
 */
const floors = (level: "standard" | "high") =>
  CONTRAST_PAIRS.flatMap((p) => {
    const min = p[level];
    return min === null ? [] : [[p.fg, p.bgs, min] as const];
  });

/**
 * Pairs high contrast can't reach for a given ramp, with the reason. Empty: a
 * new entry needs one.
 */
const HC_EXEMPT: ReadonlyArray<{ match: RegExp; why: string }> = [];

function failingPairs(level: "standard" | "high"): { failures: string[]; checked: number } {
  const failures: string[] = [];
  let checked = 0;
  for (const mode of MODES) {
    for (const brand of BRAND_FAMILY_NAMES) {
      for (const neutral of NEUTRAL_FAMILY_NAMES) {
        for (const strength of STRENGTHS) {
          const vars = resolveSemanticColors(mode, {
            brandRamp: getCoreFamily(brand),
            neutralRamp: getNeutralRamp(neutral, strength),
            contrast: level,
          });
          checked++;
          for (const [fg, bgs, min] of floors(level)) {
            const ratio = Math.min(...bgs.map((bg) => contrastRatio(vars[fg]!, vars[bg]!)));
            const line = `${mode} ${brand}/${neutral}@${strength} ${fg} on ${bgs.join(" | ")} ${ratio.toFixed(2)}:1 < ${min}`;
            if (ratio < min && !HC_EXEMPT.some((e) => level === "high" && e.match.test(line))) {
              failures.push(line);
            }
          }
        }
      }
    }
  }
  return { failures, checked };
}

describe("semantic contrast across every brand × neutral × mode", () => {
  it("clears every WCAG floor", () => {
    const { failures, checked } = failingPairs("standard");
    expect(checked).toBe(
      BRAND_FAMILY_NAMES.length * NEUTRAL_FAMILY_NAMES.length * STRENGTHS.length * 2,
    );
    expect(failures, `${failures.length} failing pairs:\n${failures.join("\n")}`).toEqual([]);
  });
});

describe("high contrast across every brand × neutral × mode", () => {
  it("clears every high-contrast floor: 7:1 text, 4.5:1 focus and inputs, 3:1 boundaries", () => {
    const { failures } = failingPairs("high");
    expect(failures, `${failures.length} failing pairs:\n${failures.join("\n")}`).toEqual([]);
  });

  it("never moves the surfaces, the overlays or the curtain", () => {
    for (const mode of MODES) {
      const opts = { brandRamp: getCoreFamily("mars"), neutralRamp: getNeutralRamp("flint") };
      const standard = resolveSemanticColors(mode, opts);
      const high = resolveSemanticColors(mode, { ...opts, contrast: "high" });
      for (const name of Object.keys(standard)) {
        if (/--color-surface-|--color-interactive-(ui|secondary|ghost)-/.test(name)) {
          expect(high[name], `${mode} ${name}`).toBe(standard[name]);
        }
      }
    }
  });

  it("leaves standard contrast exactly as it was", () => {
    for (const mode of MODES) {
      const opts = { brandRamp: getCoreFamily("lime"), neutralRamp: getNeutralRamp("stone") };
      expect(resolveSemanticColors(mode, { ...opts, contrast: "standard" })).toEqual(
        resolveSemanticColors(mode, opts),
      );
      expect(resolveSemanticRefs(mode, { ...opts, contrast: "standard" })).toEqual(
        resolveSemanticRefs(mode, opts),
      );
    }
  });
});

/**
 * The status fills in dark mode, which don't follow the brand.
 *
 * A solid Tag draws `--color-content-light` on its status fill, so each fill
 * holds 4.5:1 under it. (Light mode's success, caution and info-secondary
 * fills are a known gap, recorded in Tag.css.) Each solid fill is its own
 * token, apart from `--color-status-*`, because that one is also drawn
 * straight on the surfaces (Toast's icon and border, Avatar's dot), where a
 * graphic needs 3:1. Dark caution already needs the split at standard
 * contrast; at high contrast every status does, since the status colours
 * walk lighter for the page while the fills walk darker for the label.
 */
describe("status fills in dark mode", () => {
  const STATUSES = ["success", "info", "info-secondary", "caution", "error"];

  it("hold 4.5:1 under the solid Tag's label, and each status 3:1 on every surface", () => {
    const failures: string[] = [];
    for (const contrast of ["standard", "high"] as const) {
      for (const neutral of NEUTRAL_FAMILY_NAMES) {
        for (const strength of STRENGTHS) {
          const vars = resolveSemanticColors("dark", {
            brandRamp: getCoreFamily(BRAND_FAMILY_NAMES[0]!),
            neutralRamp: getNeutralRamp(neutral, strength),
            contrast,
          });
          const at = `${contrast} ${neutral}@${strength}`;
          for (const s of STATUSES) {
            const fill = `--color-status-${s}-solid`;
            const ratio = contrastRatio(vars["--color-content-light"]!, vars[fill]!);
            if (!(ratio >= 4.5))
              failures.push(`${at} ${fill} ${ratio.toFixed(2)}:1 under the label`);
          }
          // Caution is the one that fails 3:1 at standard contrast if it moves;
          // high contrast holds them all to it (CONTRAST_PAIRS).
          for (const s of contrast === "high" ? STATUSES : ["caution"]) {
            for (const bed of SURFACE_BEDS) {
              const ratio = contrastRatio(vars[`--color-status-${s}`]!, vars[bed]!);
              if (!(ratio >= 3)) failures.push(`${at} ${s} on ${bed} ${ratio.toFixed(2)}:1`);
            }
          }
        }
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("are their status colours at standard contrast, except caution's", () => {
    // Nothing a theme sees changes until high contrast moves them apart.
    for (const mode of ["light", "dark"] as const) {
      const refs = resolveSemanticRefs(mode, {
        brandRamp: getCoreFamily("mars"),
        neutralRamp: getNeutralRamp("flint"),
      });
      for (const s of STATUSES) {
        if (s === "caution" && mode === "dark") continue;
        expect(refs[`--color-status-${s}-solid`], `${mode} ${s}`).toEqual(
          refs[`--color-status-${s}`],
        );
      }
    }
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

/**
 * The same roles under `contrastStandard: "apca"`, held to Lc 60.
 *
 * Only the roles the resolver derives are switched: the filled-button label and
 * the fill states under it, the link, and the outline button's hover and press
 * fills. Under APCA, a resting primary has to be one the builder's picker
 * offers, because mid-tone fills read below Lc 60 under both near-white and
 * near-black, so each case starts at every step from 1000 whose label clears it.
 */
describe("semantic contrast under APCA", () => {
  const APCA_MIN = 60;
  const APCA_PAIRS: Array<[string, string[]]> = [
    ["--color-interactive-tertiary-default", [...SURFACE_BEDS]],
    [
      "--color-content-light",
      ["--color-interactive-tertiary-hover", "--color-interactive-tertiary-active"],
    ],
    [
      "--color-interactive-contents",
      [
        "--color-interactive-primary-default",
        "--color-interactive-primary-hover",
        "--color-interactive-primary-active",
      ],
    ],
  ];

  it("clears Lc 60 on every derived role, for every primary shade with a readable label", () => {
    const failures: string[] = [];
    let checked = 0;
    for (const mode of MODES) {
      for (const brand of BRAND_FAMILY_NAMES) {
        const brandRamp = getCoreFamily(brand);
        for (const neutral of NEUTRAL_FAMILY_NAMES) {
          const neutralRamp = getNeutralRamp(neutral, DEFAULT_NEUTRAL_TINT);
          const shades = CORE_STEPS.slice(CORE_STEPS.indexOf("1000")).filter(
            (s) =>
              Math.abs(pickPrimaryLabel(brandRamp[s]!.hex, neutralRamp, "apca").lc) >= APCA_MIN,
          );
          for (const brandShade of shades) {
            const vars = resolveSemanticColors(mode, {
              brandRamp,
              neutralRamp,
              brandShade,
              contrastStandard: "apca",
            });
            checked++;
            for (const [fg, bgs] of APCA_PAIRS) {
              const lc = Math.min(...bgs.map((bg) => textContrast(vars[fg]!, vars[bg]!, "apca")));
              if (lc < APCA_MIN) {
                failures.push(
                  `${mode} ${brand}@${brandShade}/${neutral} ${fg} Lc ${lc.toFixed(1)}`,
                );
              }
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(BRAND_FAMILY_NAMES.length * NEUTRAL_FAMILY_NAMES.length * 2);
    expect(failures, `${failures.length} failing pairs:\n${failures.join("\n")}`).toEqual([]);
  });

  // High contrast holds the same derived roles to APCA's stricter grade, the
  // way it holds them to 7:1 under WCAG. The resting fill may walk here, so
  // every brand is checked at its default shade.
  it("clears Lc 75 on every derived role at high contrast", () => {
    const failures: string[] = [];
    for (const mode of MODES) {
      for (const brand of BRAND_FAMILY_NAMES) {
        for (const neutral of NEUTRAL_FAMILY_NAMES) {
          const vars = resolveSemanticColors(mode, {
            brandRamp: getCoreFamily(brand),
            neutralRamp: getNeutralRamp(neutral, DEFAULT_NEUTRAL_TINT),
            contrast: "high",
            contrastStandard: "apca",
          });
          for (const [fg, bgs] of APCA_PAIRS) {
            const lc = Math.min(...bgs.map((bg) => textContrast(vars[fg]!, vars[bg]!, "apca")));
            if (lc < 75) failures.push(`${mode} ${brand}/${neutral} ${fg} Lc ${lc.toFixed(1)}`);
          }
        }
      }
    }
    expect(failures, `${failures.length} failing pairs:\n${failures.join("\n")}`).toEqual([]);
  });

  it("is opt-in: leaving the standard out resolves exactly as WCAG", () => {
    for (const mode of MODES) {
      const opts = { brandRamp: getCoreFamily("mars"), neutralRamp: getCoreFamily("grey") };
      expect(resolveSemanticColors(mode, opts)).toEqual(
        resolveSemanticColors(mode, { ...opts, contrastStandard: "wcag" }),
      );
    }
  });

  // Mars 1300 is a mid-tone: WCAG 2.x puts the near-black label on it, APCA the
  // near-white one. If the option stopped reaching the label pick, the two
  // standards would resolve the same.
  it("lets APCA choose a different label than WCAG", () => {
    const opts = {
      brandRamp: getCoreFamily("mars"),
      neutralRamp: getCoreFamily("grey"),
      brandShade: "1300",
    };
    const wcag = resolveSemanticColors("light", opts);
    const apca = resolveSemanticColors("light", { ...opts, contrastStandard: "apca" });
    expect(apca["--color-interactive-contents"]).not.toBe(wcag["--color-interactive-contents"]);
  });
});
