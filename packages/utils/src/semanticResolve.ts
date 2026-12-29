/**
 * Resolver for the canonical semantic color map.
 *
 * Kept separate from semanticColorMap.ts so the map stays a plain table that
 * mirrors the token JSON line for line (`semanticColorMap.test.ts` checks it).
 *
 * Resolves each "family.step" reference against the chosen brand and neutral
 * families ("brand.*" → brand family, "grey.*" → neutral family, any other
 * family → its fixed core ramp), passing raw CSS values through unchanged.
 * Used for both the builder's live preview and theme CSS export.
 */

import { semanticColorMap } from "./semanticColorMap.js";
import { getAuthoredFamily, BRAND_FAMILY_NAMES, CORE_FAMILY_NAMES, CORE_STEPS } from "./coreColors.js";
import { getCoreFamily } from "./families.js";
import {
  CHART_BRAND_SHADES,
  CHART_SEQ_STEPS,
  chartSeparation,
  chartSlotsFor,
  pickBrandSequential,
  pickBrandShades,
} from "./chartPalette.js";
import type { ColorRamp } from "./colorGeneration.js";
import {
  apcaContrast,
  contrastRatio,
  relativeLuminance,
  textContrast,
  TEXT_CONTRAST_HIGH,
  TEXT_CONTRAST_MIN,
  type ContrastStandard,
} from "./contrast.js";
import { CONTRAST_PAIRS, SURFACE_BEDS } from "./semanticContrastPairs.js";

const FAMILY_REF = /^([a-z]+)\.(\d+)$/;

/**
 * Translucent overlay tokens. In the shipped theme these are alpha colors
 * (e.g. `--color-interactive-ui-default` is `#fcfcfc05` in dark, `#02020205` in
 * light), but `semanticColorMap` records only the base color, as a
 * `family.step` reference or an opaque hex. Without the alpha, inputs,
 * ghost/secondary buttons, and UI control surfaces resolve to a solid fill
 * (white in dark, black in light) instead of a subtle overlay. We re-apply the
 * canonical alpha here; `semanticColorMap.test.ts` checks the result against
 * the JSON.
 *
 * The three `--color-surface-overlay-*` tokens carry their own alpha ramp
 * (overlay-primary/secondary/tertiary = 0.06/0.10/0.14); the map writes them as
 * a solid `grey.100`, so they're re-aliased to alpha here too. (They used to
 * mirror the interactive-ui ramp, but ui now steps 0.02/0.06/0.10 while the
 * overlays stay 0.06/0.10/0.14.)
 *
 * Alpha is mode-independent — only the base color (light vs dark) flips, and
 * that already comes from the map — so a single table covers both modes.
 */
const TOKEN_ALPHA: Record<string, number> = {
  "--color-interactive-ui-default": 0.02,
  "--color-interactive-ui-hover": 0.06,
  "--color-interactive-ui-active": 0.1,
  "--color-interactive-ui-selected": 0.14,
  "--color-interactive-secondary-default": 0.1,
  "--color-interactive-secondary-hover": 0.2,
  "--color-interactive-secondary-selected": 0.15,
  "--color-interactive-secondary-active": 0.15,
  "--color-interactive-ghost-default": 0,
  "--color-interactive-ghost-hover": 0.2,
  "--color-interactive-ghost-active": 0.15,
  "--color-surface-overlay-primary": 0.06,
  "--color-surface-overlay-secondary": 0.1,
  "--color-surface-overlay-tertiary": 0.14,
};

/** Apply an alpha to a `#rrggbb` hex, producing `rgba(...)`. Other forms pass through. */
function withAlpha(value: string, alpha: number): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(value);
  if (!m) return value;
  const hex = m[1]!;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Whether `cssVar` was given a colour of its own, rather than a ramp step. */
function isLiteralOverride(cssVar: string, opts: ResolveOptions): boolean {
  const value = opts.overrides?.[cssVar];
  return value !== undefined && normalizeLiteral(value) !== undefined;
}

function offsetStep(step: string, delta: number): string {
  const i = CORE_STEPS.indexOf(step);
  if (i < 0) return step;
  return CORE_STEPS[Math.min(Math.max(i + delta, 0), CORE_STEPS.length - 1)] ?? step;
}

export interface ResolveOptions {
  /** Resolved brand ramp — a chosen core family or a generated custom ramp. */
  brandRamp: ColorRamp;
  /** Resolved neutral ramp — the chosen tinted-grey family (replaces "grey.*"). */
  neutralRamp: ColorRamp;
  /**
   * Optional override for the primary interactive shade. When set, the four
   * `primary` tokens are re-derived from this step (hover +2 darker, active −1
   * lighter) instead of the authored defaults.
   */
  brandShade?: string;
  /**
   * `high` walks text, labels, borders and status colours further from what
   * they sit on until each pair in `CONTRAST_PAIRS` holds its high-contrast
   * floor: 7:1 for text, 4.5:1 for focus rings, inputs and chart lines, 3:1 for
   * every boundary. Surfaces and overlays stay put. Defaults to `standard`.
   */
  contrast?: "standard" | "high";
  /**
   * Which contrast model the contrast-derived roles are held to: WCAG 2.x
   * (4.5:1, the default) or APCA (Lc 60). The two disagree most on mid-tone
   * fills, so the standard can change the button label and the steps the
   * hover, press, link and outline-fill roles walk to. At high contrast those
   * roles aim for the standard's stricter grade, 7:1 or Lc 75; the rest of the
   * high-contrast pass stays on WCAG ratios.
   */
  contrastStandard?: ContrastStandard;
  /**
   * Colours chosen by hand, by token: a "family.step" reference (`brand` and
   * `grey` follow the theme's own ramps) or a hex, `rgb()` or `rgba()` value.
   * What the resolver derives by contrast is derived around them (the button
   * label for a new primary fill), and never replaces one at standard contrast.
   * High contrast may still walk a reference on to its floor. A token the map
   * doesn't have, or a value that isn't a colour, is ignored.
   */
  overrides?: Readonly<Record<string, string>>;
}

/** The ramp a "family.step" reference walks: the chosen brand or neutral, else its core family. */
function rampFor(family: string, opts: ResolveOptions): ColorRamp {
  return family === "brand"
    ? opts.brandRamp
    : family === "grey"
      ? opts.neutralRamp
      : getAuthoredFamily(family);
}

/** Resolve one "family.step" reference (or pass a raw value through). */
function resolveRef(ref: string, opts: ResolveOptions, cssVar: string): string {
  const m = FAMILY_REF.exec(ref);
  if (!m) return ref; // raw CSS value (#hex, rgba(), etc.)
  const [, family, step] = m;
  const ramp = rampFor(family!, opts);
  const hex = ramp[step!]?.hex;
  // Emitting the ref itself would write "grey.2400" into CSS as an invalid value.
  if (!hex) throw missingStep(ref, family!, ramp, cssVar);
  return hex;
}

/**
 * A colour as this module writes one: `#rrggbb` when it is opaque, so every
 * contrast sum here can read it, else `rgba()`. Undefined for anything that
 * isn't a hex, `rgb()` or `rgba()` value.
 */
function normalizeLiteral(value: string): string | undefined {
  const v = value.trim().toLowerCase();
  let channels: number[] | undefined;
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(v)) {
    const h = v.length === 4 ? [...v.slice(1)].map((c) => c + c).join("") : v.slice(1);
    channels = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    channels.push(h.length === 8 ? Math.round((parseInt(h.slice(6), 16) / 255) * 1000) / 1000 : 1);
  } else {
    const parts = /^rgba?\(([\d\s.,/]+)\)$/.exec(v)?.[1]?.split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts?.length === 3) channels = [...parts, 1];
    else if (parts?.length === 4) channels = parts;
  }
  if (!channels || channels.some((c, i) => !(c >= 0 && c <= (i < 3 ? 255 : 1)))) return undefined;
  const [r, g, b, a] = channels as [number, number, number, number];
  if (a < 1) return `rgba(${[r, g, b].map(Math.round).join(", ")}, ${a})`;
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

/** The overrides that name a token of the map and hold a colour it can take. */
function usableOverrides(
  refs: Record<string, string>,
  opts: ResolveOptions,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [cssVar, value] of Object.entries(opts.overrides ?? {})) {
    if (!(cssVar in refs)) continue;
    const m = FAMILY_REF.exec(value);
    if (m) {
      const [, family, step] = m;
      const known =
        family === "brand" || family === "grey" || CORE_FAMILY_NAMES.includes(family!);
      if (known && rampFor(family!, opts)[step!]?.hex) out[cssVar] = value;
      continue;
    }
    const literal = normalizeLiteral(value);
    // Everything else is read against the surfaces, so those stay opaque.
    const bed = (SURFACE_BEDS as readonly string[]).includes(cssVar);
    if (literal && !(bed && literal.startsWith("rgba"))) out[cssVar] = literal;
  }
  return out;
}

function missingStep(ref: string, family: string, ramp: ColorRamp, cssVar: string): Error {
  const which =
    family === "brand" ? "brand ramp" : family === "grey" ? "neutral ramp" : `"${family}" ramp`;
  const steps = Object.keys(ramp);
  return new Error(
    `Semantic ref "${ref}" (${cssVar}) is not in the supplied ${which} ` +
      `(steps ${steps[0]}–${steps[steps.length - 1]}). Pass a full ${CORE_STEPS.length}-step ramp, ` +
      `e.g. getCoreFamily(name); getNeutralPreset() ramps are 16-step pack presets.`,
  );
}

// ─── Contrast-derived roles ────────────────────────────────────────────────────
//
// A fixed step can't hold contrast for every brand: the families diverge by
// tens of L* mid-ramp, so the step that passes depends on a paired token (the
// fill under a label, the surface under a link) the map can't see. These roles
// start at their mapped step and walk the brand ramp until they clear the text
// floor of the chosen standard (`TEXT_CONTRAST_MIN`: 4.5:1, or Lc 60), or its
// stricter grade at high contrast (`TEXT_CONTRAST_HIGH`). Anything that already
// passes stays on its mapped step.

const PRIMARY_FILLS = [
  "--color-interactive-primary-default",
  "--color-interactive-primary-hover",
  "--color-interactive-primary-active",
  "--color-interactive-primary-selected",
] as const;

/** The one tertiary state drawn as text: the outline button's resting label. */
const LINK_STATE = "--color-interactive-tertiary-default";

/**
 * The outline button's hover and press states. Button.css fills the button
 * with these and draws `--color-content-light` on top, so they are fills under
 * a light label, not link text.
 */
const TERTIARY_FILLS = [
  "--color-interactive-tertiary-hover",
  "--color-interactive-tertiary-active",
] as const;

/** Filled-button label candidates, preferred first. */
const LABEL_REFS = ["grey.100", "grey.2400"] as const;

/** The label the resolver puts on a primary fill, and how well it reads there. */
export interface PrimaryLabel {
  /** Neutral ref the label resolves to: near-white or near-black. */
  ref: (typeof LABEL_REFS)[number];
  /** Resolved label color. */
  hex: string;
  /** WCAG 2.x ratio of the label on the fill, whichever standard chose it. */
  ratio: number;
  /** APCA Lc of the label on the fill: negative for the light label. */
  lc: number;
}

/**
 * The filled-button label (`--color-interactive-contents`) the resolver chooses
 * for a primary fill: near-white when it clears `target` under `standard`
 * (preferred), else near-black when that does, else whichever reads better.
 * `target` defaults to the standard's text floor, 4.5:1 or Lc 60. Exported so
 * shade pickers can judge a fill by the label it will actually get.
 */
export function pickPrimaryLabel(
  fillHex: string,
  neutralRamp: ColorRamp,
  standard: ContrastStandard = "wcag",
  target: number = TEXT_CONTRAST_MIN[standard],
): PrimaryLabel {
  const scored = LABEL_REFS.map((ref) => {
    const hex = neutralRamp[FAMILY_REF.exec(ref)![2]!]?.hex;
    if (!hex) throw missingStep(ref, "grey", neutralRamp, "--color-interactive-contents");
    const label = { ref, hex, ratio: contrastRatio(hex, fillHex), lc: apcaContrast(hex, fillHex) };
    return { label, score: textContrast(hex, fillHex, standard) };
  });
  const pick =
    scored.find((c) => c.score >= target) ?? scored.reduce((a, b) => (b.score > a.score ? b : a));
  return pick.label;
}

function brandStep(ref: string | undefined): string | undefined {
  const m = ref ? FAMILY_REF.exec(ref) : null;
  return m && m[1] === "brand" ? m[2] : undefined;
}

/**
 * From `start`, walk the ramp one step at a time in `dir` (+1 darker, −1
 * lighter) and return the first step not in `avoid` whose `rate` clears
 * `target`. If the ramp runs out, return the best-scoring candidate seen, so a
 * hopeless ramp degrades rather than throws.
 *
 * `rate` scores a candidate step's color, and says which side of the pairing
 * the candidate is on: APCA reads text-on-fill differently from fill-under-text,
 * so the caller has to put the text color first.
 */
function pickStep(
  ramp: ColorRamp,
  start: string,
  dir: 1 | -1,
  rate: (hex: string) => number,
  target: number,
  avoid: ReadonlySet<string> = new Set(),
): string {
  let best = start;
  let bestScore = -1;
  for (let i = CORE_STEPS.indexOf(start); i >= 0 && i < CORE_STEPS.length; i += dir) {
    const step = CORE_STEPS[i]!;
    const hex = ramp[step]?.hex;
    if (!hex || avoid.has(step)) continue;
    const score = rate(hex);
    if (score >= target) return step;
    if (score > bestScore) [best, bestScore] = [step, score];
  }
  return best;
}

/** A WCAG `rate` for `pickStep`: the candidate's worst ratio against `beds`. */
const worstRatio =
  (beds: string[]) =>
  (hex: string): number =>
    Math.min(...beds.map((b) => contrastRatio(hex, b)));

/**
 * The map for a mode after the primary-shade override and the contrast-derived
 * roles are applied — still as "family.step" refs, so `resolveSemanticRefs`
 * can keep the primitive alias to whichever step was chosen.
 */
function effectiveRefs(mode: "light" | "dark", opts: ResolveOptions): Record<string, string> {
  const refs: Record<string, string> = { ...semanticColorMap[mode] };
  const hex = (cssVar: string): string => resolveRef(refs[cssVar]!, opts, cssVar);
  const high = opts.contrast === "high";
  const standard = opts.contrastStandard ?? "wcag";
  // The floor the contrast-derived roles walk to: the standard's text floor
  // (4.5:1 or Lc 60), or its stricter grade at high contrast (7:1 or Lc 75).
  const target = (high ? TEXT_CONTRAST_HIGH : TEXT_CONTRAST_MIN)[standard];
  /** How well `text` reads on `bg` under the chosen standard. */
  const reads = (text: string, bg: string): number => textContrast(text, bg, standard);

  // Optional primary-shade override (the builder's primary-color tool).
  if (opts.brandShade) {
    const s = opts.brandShade;
    const set = (cssVar: string, step: string): void => {
      if (opts.brandRamp[step]) refs[cssVar] = `brand.${step}`;
    };
    set("--color-interactive-primary-default", s);
    set("--color-interactive-primary-selected", s);
    set("--color-interactive-primary-hover", offsetStep(s, +2));
    set("--color-interactive-primary-active", offsetStep(s, -1));
  }

  // Colours chosen by hand go in before anything is derived, so the roles below
  // are chosen around them, and again at the end, so none of those replaces one.
  const overrides = usableOverrides(refs, opts);
  Object.assign(refs, overrides);

  // Filled-button label: whichever of near-white / near-black reads on the
  // resting fill (white preferred), then any other fill state that fails with
  // that label walks away from it — darker under a light label, lighter under
  // a dark one — staying distinct from the resting step.
  let restStep = brandStep(refs["--color-interactive-primary-default"]);
  if (restStep) {
    const pick = pickPrimaryLabel(
      hex("--color-interactive-primary-default"),
      opts.neutralRamp,
      standard,
      target,
    );
    refs["--color-interactive-contents"] = pick.ref;

    const away: 1 | -1 = pick.ref === LABEL_REFS[0] ? 1 : -1;
    // At standard contrast the resting fill is the brand's own and never moves:
    // the label is chosen for it. At high contrast, when neither label reaches
    // the high-contrast grade on it, the fill walks away from the label until
    // one does, and the selected state follows it.
    if (high && reads(pick.hex, hex("--color-interactive-primary-default")) < target) {
      const onFill = (fill: string) => reads(pick.hex, fill);
      restStep = pickStep(opts.brandRamp, restStep, away, onFill, target);
      refs["--color-interactive-primary-default"] = `brand.${restStep}`;
      refs["--color-interactive-primary-selected"] = `brand.${restStep}`;
    }
    const used = new Set([restStep]);
    for (const cssVar of PRIMARY_FILLS.slice(1)) {
      const step = brandStep(refs[cssVar]);
      if (!step || reads(pick.hex, hex(cssVar)) >= target) {
        if (step) used.add(step);
        continue;
      }
      // Selected mirrors the resting fill, so it may share its step.
      const avoid = cssVar.endsWith("-selected") ? new Set<string>() : used;
      const onFill = (fill: string) => reads(pick.hex, fill);
      const next = pickStep(opts.brandRamp, step, away, onFill, target, avoid);
      refs[cssVar] = `brand.${next}`;
      used.add(next);
    }
  } else if (!refs["--color-interactive-primary-default"]!.startsWith("rgba")) {
    // A resting fill chosen off the brand ramp has no step to walk, but its
    // label still has to read on it.
    refs["--color-interactive-contents"] = pickPrimaryLabel(
      hex("--color-interactive-primary-default"),
      opts.neutralRamp,
      standard,
      target,
    ).ref;
  }

  // Link text (the outline button's resting label and border) must read at
  // body size on both surfaces. Walk toward the page's opposite end: lighter
  // in dark mode, darker in light.
  const linkStep = brandStep(refs[LINK_STATE]);
  if (linkStep) {
    // High contrast holds the link on every surface, the page's base included.
    const beds = high
      ? SURFACE_BEDS.map(hex)
      : [hex("--color-surface-primary"), hex("--color-surface-secondary")];
    const toward: 1 | -1 = mode === "dark" ? -1 : 1;
    const worst = (link: string) => Math.min(...beds.map((bed) => reads(link, bed)));
    refs[LINK_STATE] = `brand.${pickStep(opts.brandRamp, linkStep, toward, worst, target)}`;
  }

  // Outline-button fills: on hover and press the button fills solid with
  // `--color-content-light` on top, so each fill walks away from that label
  // (darker, since it is near-white in both modes) until the label reads.
  // Each state also starts at least a step darker than the one before it, as
  // the map has them (dark 1100 → 1400 → 1500, light 1500 → 1600 → 1700), so
  // the button deepens on hover and again on press. Without that floor, a
  // brand whose resting outline had to walk far (lime in light mode) would
  // lighten on hover.
  //
  // These used to be walked as link text, against the surfaces, because
  // CONTRAST-AUDIT Task 3 lumped them in with the link. In dark mode that walk
  // pulls toward the page's light end, the opposite of what a light label
  // needs: utils 4.0.0 moved mars from a 7.29:1 hover to 3.45:1 and left every
  // dark brand failing, down to 1.15:1. No check paired these fills with their
  // label, so nothing noticed.
  const label = hex("--color-content-light");
  let prev = brandStep(refs[LINK_STATE]);
  for (const cssVar of TERTIARY_FILLS) {
    const step = brandStep(refs[cssVar]);
    if (!step) continue;
    const from =
      prev && CORE_STEPS.indexOf(step) <= CORE_STEPS.indexOf(prev) ? offsetStep(prev, +1) : step;
    prev = pickStep(opts.brandRamp, from, 1, (fill) => reads(label, fill), target);
    refs[cssVar] = `brand.${prev}`;
  }

  applyChartColors(refs, mode, opts);

  Object.assign(refs, overrides);
  if (high) raiseContrast(refs, mode, opts);
  return refs;
}

// ─── Chart colours ─────────────────────────────────────────────────────────────
//
// Slot 1 of the categorical palette is the brand: the step a primary button
// rests on, walked to 3:1 on the surfaces when it falls short, since it colours
// every single-series chart. Slots 2 to 14 are chosen for that brand
// (`chartSlotsFor`), the branded palette and its sequential scale are shades of
// the brand ramp (`pickBrandShades`, `pickBrandSequential`), and all of them
// are chosen against the default grey neutral, so a neutral or its tint never
// repaints a series. CHARTS.md, "The palette", has the checks.

/** The contrast slot 1 holds on every surface: a graphic's 3:1 (WCAG 1.4.11). */
const CHART_LEAD_CONTRAST = 3;

/**
 * The neutral chart colours are chosen against, whichever the theme uses.
 * Marked pure, so a bundle that never resolves a theme drops the lookup.
 */
const CHART_NEUTRAL = /* @__PURE__ */ getCoreFamily("grey");

/** The brand ramp's step for slot 1 in `mode`, walked against the surfaces of `neutralRamp`. */
function chartLeadStep(
  mode: "light" | "dark",
  opts: ResolveOptions,
  neutralRamp: ColorRamp,
): string {
  const rest =
    opts.brandShade && opts.brandRamp[opts.brandShade]
      ? opts.brandShade
      : brandStep(semanticColorMap[mode]["--color-interactive-primary-default"]);
  const start = rest ?? "1400";
  const surfaces = { ...opts, neutralRamp };
  const beds = SURFACE_BEDS.map((bed) => resolveRef(semanticColorMap[mode][bed]!, surfaces, bed));
  return pickStep(
    opts.brandRamp,
    start,
    mode === "dark" ? -1 : 1,
    worstRatio(beds),
    CHART_LEAD_CONTRAST,
  );
}

/** A map token resolved against the chart neutral. */
function chartNeutralHex(mode: "light" | "dark", cssVar: string, opts: ResolveOptions): string {
  return resolveRef(
    semanticColorMap[mode][cssVar]!,
    { ...opts, neutralRamp: CHART_NEUTRAL },
    cssVar,
  );
}

/**
 * Steps Other may take: from the map's grey toward contrast with the surface,
 * those far enough from slot 1 for a folded donut, whose Other slice wraps
 * round to slot 1, nearest first. The map's step alone if none is. Only that
 * way, because Other holds 3:1 on the surfaces as slot 1 does
 * (`CONTRAST_PAIRS`), and in light mode the grey below the map's is under it.
 * So a muted brand, grey-like down the whole band, darkens Other in light mode.
 */
function chartOtherSteps(mode: "light" | "dark", leadHex: string): string[] {
  const start = FAMILY_REF.exec(semanticColorMap[mode]["--color-chart-other"]!)?.[2] ?? "1500";
  const dir = mode === "dark" ? -1 : 1;
  const steps: string[] = [];
  for (let i = CORE_STEPS.indexOf(start); i >= 0 && i < CORE_STEPS.length; i += dir) {
    const step = CORE_STEPS[i]!;
    const hex = CHART_NEUTRAL[step]?.hex;
    if (hex && chartSeparation(hex, leadHex) >= 1) steps.push(step);
  }
  return steps.length ? steps : [start];
}

/** The core family a brand ramp is, if it is one: slots 2 to 14 leave it out. */
function brandFamilyOf(ramp: ColorRamp): string | undefined {
  const probe = ["700", "1400", "2100"];
  return BRAND_FAMILY_NAMES.find((family) => {
    const core = getAuthoredFamily(family);
    return probe.every((step) => core[step]?.hex.toLowerCase() === ramp[step]?.hex.toLowerCase());
  });
}

function applyChartColors(
  refs: Record<string, string>,
  mode: "light" | "dark",
  opts: ResolveOptions,
): void {
  const lead = chartLeadStep(mode, opts, opts.neutralRamp);
  for (const cssVar of ["--color-chart-1", "--color-chart-brand", "--color-chart-brand-1"]) {
    refs[cssVar] = `brand.${lead}`;
  }

  // Everything below is chosen against the chart neutral, in both modes.
  const leadHex = (m: "light" | "dark") =>
    opts.brandRamp[chartLeadStep(m, opts, CHART_NEUTRAL)]!.hex;
  const otherSteps = {
    light: chartOtherSteps("light", leadHex("light")),
    dark: chartOtherSteps("dark", leadHex("dark")),
  };
  const hexes = (steps: string[]) => steps.map((step) => CHART_NEUTRAL[step]!.hex);
  const family = brandFamilyOf(opts.brandRamp);
  const choice = chartSlotsFor(
    { light: leadHex("light"), dark: leadHex("dark") },
    { light: hexes(otherSteps.light), dark: hexes(otherSteps.dark) },
    family ? [family] : [],
  );
  const otherStep = otherSteps[mode][choice.other[mode]]!;
  const otherHex = CHART_NEUTRAL[otherStep]!.hex;
  refs["--color-chart-other"] = `grey.${otherStep}`;
  choice.slots.forEach((slot, i) => {
    refs[`--color-chart-${i + 2}`] = `${slot.family}.${slot[mode]}`;
  });

  const surface = chartNeutralHex(mode, "--color-surface-primary", opts);
  const shades = pickBrandShades(opts.brandRamp, lead, surface, otherHex).steps;
  shades.slice(1, CHART_BRAND_SHADES).forEach((step, i) => {
    refs[`--color-chart-brand-${i + 2}`] = `brand.${step}`;
  });

  // A scale is magnitude, not identity, so it is held to the theme's own
  // surface: its palest step must show on whatever tint the neutral has.
  const ownSurface = resolveRef(refs["--color-surface-primary"]!, opts, "--color-surface-primary");
  pickBrandSequential(opts.brandRamp, ownSurface, mode)
    .steps.slice(0, CHART_SEQ_STEPS)
    .forEach((step, i) => {
      refs[`--color-chart-brand-seq-${i + 1}`] = `brand.${step}`;
    });
}

/**
 * The high-contrast pass over `CONTRAST_PAIRS`: every pair that falls short of
 * its `high` floor walks its own ramp until it holds. A foreground moves
 * further from its backgrounds in the direction it already sits (darker text
 * on light surfaces, lighter on dark), or the scheme's way when it sits between
 * them; a fill moves away from the label drawn on it. Raw literals (`#fff`,
 * `rgba()`) have no ramp and stay. A ramp that runs out keeps its best step.
 */
function raiseContrast(
  refs: Record<string, string>,
  scheme: "light" | "dark",
  opts: ResolveOptions,
): void {
  const hex = (cssVar: string): string => resolveRef(refs[cssVar]!, opts, cssVar);
  const walk = (cssVar: string, beds: string[], dir: 1 | -1, target: number): void => {
    const m = FAMILY_REF.exec(refs[cssVar] ?? "");
    if (!m) return;
    const [, family, step] = m;
    refs[cssVar] =
      `${family}.${pickStep(rampFor(family!, opts), step!, dir, worstRatio(beds), target)}`;
  };
  const worst = (fg: string, bgs: string[]): number =>
    Math.min(...bgs.map((bg) => contrastRatio(fg, bg)));

  for (const pair of CONTRAST_PAIRS) {
    if (pair.high === null || pair.walk === "derived") continue;
    if (!(pair.fg in refs) || pair.bgs.some((bg) => !(bg in refs))) continue;
    const fg = hex(pair.fg);
    const bgs = pair.bgs.map(hex);
    if (worst(fg, bgs) >= pair.high) continue;

    if (pair.walk === "fg") {
      const l = relativeLuminance(fg);
      const lum = bgs.map(relativeLuminance);
      const dir: 1 | -1 = lum.every((b) => b > l)
        ? 1
        : lum.every((b) => b < l)
          ? -1
          : scheme === "light"
            ? 1
            : -1;
      walk(pair.fg, bgs, dir, pair.high);
    } else {
      for (const bg of pair.bgs) {
        const dir: 1 | -1 = relativeLuminance(fg) > relativeLuminance(hex(bg)) ? 1 : -1;
        walk(bg, [fg], dir, pair.high);
      }
    }
  }
}

/**
 * Resolve the canonical semantic map for a mode into a flat
 * `{ "--color-…": "#hex" }` object, substituting the chosen brand and neutral
 * families. Used for both the live preview (inline styles) and theme export.
 *
 * The filled-button label (`--color-interactive-contents`), the primary fill
 * states, the link color and the outline button's hover/press fills are chosen
 * by contrast against what they are paired with, so they hold WCAG AA (or APCA
 * Lc 60, with `contrastStandard: "apca"`) for any brand. Throws if a ref's step
 * is missing from the supplied ramp.
 */
export function resolveSemanticColors(
  mode: "light" | "dark",
  opts: ResolveOptions,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [cssVar, ref] of Object.entries(effectiveRefs(mode, opts))) {
    out[cssVar] = resolveRef(ref, opts, cssVar);
  }

  // Bare brand token — the brand primary color (tracks the chosen primary shade).
  out["--brand"] = out["--color-interactive-primary-default"]!;

  // Re-apply the alpha the map leaves out for translucent overlay tokens. A
  // literal chosen by hand carries its own.
  for (const [cssVar, alpha] of Object.entries(TOKEN_ALPHA)) {
    if (isLiteralOverride(cssVar, opts)) continue;
    const v = out[cssVar];
    if (v) out[cssVar] = withAlpha(v, alpha);
  }

  return out;
}

/**
 * A resolved semantic token, keeping the link to its primitive where one exists.
 *
 * - `alias` — the token references a global/primitive step. `group` is the
 *   primitive group it points at (`"brand"` and `"neutral"` for the swappable
 *   families, otherwise the fixed core family name like `"crimson"`); `step` is
 *   the ramp step; `hex` is the fully-resolved value (matches
 *   `resolveSemanticColors`), used to materialise the primitive itself.
 * - `raw` — a literal CSS value with no primitive (mode-specific `#hex`/`rgba()`
 *   literals, plus the translucent overlay tokens whose alpha can't ride on an
 *   opaque primitive alias).
 */
export type SemanticRef =
  | { kind: "alias"; group: string; step: string; hex: string }
  | { kind: "raw"; value: string };

/** Map a raw token family to its primitive group (swappable roles vs fixed core). */
function familyToGroup(family: string): string {
  return family === "brand" ? "brand" : family === "grey" ? "neutral" : family;
}

/**
 * Resolve the canonical semantic map for a mode into reference-preserving
 * tokens. The same substitutions, brand-shade override and overlay-alpha rules
 * as `resolveSemanticColors` apply — so every `alias.hex` and `raw.value` here
 * is byte-identical to that function's output — but the primitive link is kept
 * (as an `alias`) wherever the source map expresses one. Used by the theme
 * export to emit a `primitive` layer plus aliasing semantic tokens (Figma
 * variable aliases / DTCG references).
 */
export function resolveSemanticRefs(
  mode: "light" | "dark",
  opts: ResolveOptions,
): Record<string, SemanticRef> {
  const out: Record<string, SemanticRef> = {};
  for (const [cssVar, ref] of Object.entries(effectiveRefs(mode, opts))) {
    const m = FAMILY_REF.exec(ref);
    if (!m) {
      out[cssVar] = { kind: "raw", value: ref }; // raw CSS literal (#hex / rgba())
      continue;
    }
    const [, family, step] = m;
    out[cssVar] = {
      kind: "alias",
      group: familyToGroup(family!),
      step: step!,
      hex: resolveRef(ref, opts, cssVar),
    };
  }

  // Bare brand token tracks the primary interactive color (same alias).
  const primary = out["--color-interactive-primary-default"];
  if (primary) out["--brand"] = primary;

  // Translucent overlays: alpha can't ride on an opaque primitive alias, so
  // emit the resolved color as a raw rgba() literal (matches resolveSemanticColors).
  for (const [cssVar, alpha] of Object.entries(TOKEN_ALPHA)) {
    const cur = out[cssVar];
    if (!cur || isLiteralOverride(cssVar, opts)) continue;
    const base = cur.kind === "alias" ? cur.hex : cur.value;
    out[cssVar] = { kind: "raw", value: withAlpha(base, alpha) };
  }

  return out;
}
