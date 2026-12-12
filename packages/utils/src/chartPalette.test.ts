/**
 * The chart palette, held to the checks it is chosen by.
 *
 * Slot 1 of `--color-chart-1..14` is the theme's brand. Slots 2 to 14 are
 * chosen for each brand by `chartSlotsFor` (chartPalette.ts): the set that
 * keeps its closest pair apart, in the order that keeps every pair a chart can
 * put side by side apart for colour-blind readers, in both modes (CHARTS.md,
 * "The palette"). The order is part of the palette: neighbouring slots are
 * what a stacked bar, a grouped bar or two adjacent lines put side by side,
 * and a donut's last slice touches its first. Every check here runs for every
 * brand family and a sweep of custom brand colours, since a brand can land
 * anywhere on the wheel.
 *
 * The branded palette, `--color-chart-brand-1..4`, and its scale,
 * `--color-chart-brand-seq-1..7`, are shades of the brand, held to the same
 * kind of checks ("Branded palette" below).
 *
 * The fixed scales, `--color-chart-seq-1..7` and `--color-chart-div-1..9`, came
 * out of a search with their own gates ("Scales" below). They carry magnitude
 * rather than identity, so what they must keep is order: every step further
 * from the surface than the last, each step apart from the next, and a
 * diverging scale's two arms apart from each other at every distance from its
 * midpoint.
 *
 * The maths (chartPalette.ts): OKLab distance ×100 ("ΔE"), under protanopia
 * and deuteranopia as simulated by Machado, Oliveira and Fernandes (2009) at
 * full severity, applied in linear sRGB.
 */
import { describe, expect, it } from "vitest";
import type { ColorRamp } from "./colorGeneration.js";
import { generateColorRamp } from "./colorGeneration.js";
import { BRAND_FAMILY_NAMES, NEUTRAL_FAMILY_NAMES } from "./coreColors.js";
import { getCoreFamily } from "./families.js";
import {
  DEFAULT_NEUTRAL_TINT,
  MAX_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  getNeutralRamp,
} from "./neutralGeneration.js";
import { resolveSemanticColors, resolveSemanticRefs } from "./semanticResolve.js";
import { semanticColorMap } from "./semanticColorMap.js";
import { contrastRatio } from "./contrast.js";
import {
  BRAND_SEQ_TIERS,
  BRAND_SHADE_TIERS,
  BRAND_SHADE_PAIRS,
  CHART_BRAND_SHADES,
  CHART_BRAND_TOKENS,
  CHART_DONUT_SLOTS,
  CHART_GATES,
  CHART_NEUTRAL_FAMILIES,
  CHART_SEQ_STEPS,
  CHART_SLOT_COUNT,
  CHART_STATUS_FAMILIES,
  chartBandPlace,
  chartCvdDeltaE as cvd,
  chartDeltaE as deltaE,
  chartLch as lch,
  chartOtherNeighbours,
  chartTouchingPairs,
} from "./chartPalette.js";

const MODES = ["light", "dark"] as const;
type Mode = (typeof MODES)[number];
const SLOTS = Array.from({ length: CHART_SLOT_COUNT }, (_, i) => `--color-chart-${i + 1}`);
const SHADES = Array.from({ length: CHART_BRAND_SHADES }, (_, i) => `--color-chart-brand-${i + 1}`);
const BRAND_SEQ = Array.from(
  { length: CHART_SEQ_STEPS },
  (_, i) => `--color-chart-brand-seq-${i + 1}`,
);
const GREY = getCoreFamily("grey");
const STRENGTHS = [MIN_NEUTRAL_TINT, DEFAULT_NEUTRAL_TINT, MAX_NEUTRAL_TINT];

/** A brand to check: every core brand family, then a sweep of custom colours round the wheel. */
interface Brand {
  name: string;
  ramp: ColorRamp;
  family?: string;
  /**
   * A muted custom brand (chroma 0.08), whose ramp runs out of chroma before
   * its ends. Its shades and scale may need a later tier of gates; every other
   * brand meets the first.
   */
  muted?: boolean;
}
const BRANDS: Brand[] = [
  ...BRAND_FAMILY_NAMES.map((family) => ({ name: family, ramp: getCoreFamily(family), family })),
  ...[0.08, 0.16].flatMap((chroma) =>
    Array.from({ length: 36 }, (_, i) => ({
      name: `custom oklch(0.58 ${chroma} ${i * 10})`,
      ramp: generateColorRamp(`oklch(0.58 ${chroma} ${i * 10})`),
      muted: chroma < 0.1,
    })),
  ),
];

/** A ref's family and step, as the map writes it. */
function refOf(mode: Mode, ramp: ColorRamp, name: string, neutralRamp: ColorRamp = GREY) {
  const r = resolveSemanticRefs(mode, { brandRamp: ramp, neutralRamp })[name]!;
  if (r.kind !== "alias") throw new Error(`${name} is not an alias`);
  return { family: r.group === "neutral" ? "grey" : r.group, step: r.step };
}

function palette(mode: Mode, ramp: ColorRamp, neutralRamp: ColorRamp = GREY) {
  const vars = resolveSemanticColors(mode, { brandRamp: ramp, neutralRamp });
  return {
    vars,
    slots: SLOTS.map((name) => vars[name]!),
    families: SLOTS.map((name) => refOf(mode, ramp, name, neutralRamp).family),
    shades: SHADES.map((name) => vars[name]!),
    brandSeq: BRAND_SEQ.map((name) => vars[name]!),
    surface: vars["--color-surface-primary"]!,
    beds: ["--color-surface-base", "--color-surface-primary", "--color-surface-secondary"].map(
      (name) => vars[name]!,
    ),
    other: vars["--color-chart-other"]!,
  };
}

/** Run `check` for every brand and mode, and collect what fails. */
function sweep(check: (brand: Brand, mode: Mode, fail: (what: string) => void) => void): string[] {
  const failures: string[] = [];
  for (const brand of BRANDS) {
    for (const mode of MODES)
      check(brand, mode, (what) => failures.push(`${brand.name} ${mode}: ${what}`));
  }
  return failures;
}

const pairLabel = (i: number, j: number, a: string, b: string) =>
  `slots ${i + 1}↔${j + 1} (${a}, ${b})`;

describe("chart palette", () => {
  it("ships the default brand's palette: the map holds what the resolver chooses for mars", () => {
    const mars = getCoreFamily("mars");
    for (const mode of MODES) {
      for (const name of [...SLOTS, "--color-chart-brand", ...SHADES, ...BRAND_SEQ]) {
        const { family, step } = refOf(mode, mars, name);
        expect(semanticColorMap[mode][name], `${mode} ${name}`).toBe(`${family}.${step}`);
      }
    }
  });

  it("lists every chart token a brand changes in CHART_BRAND_TOKENS, for pages that swap the brand", () => {
    const missing = new Set<string>();
    const mars = getCoreFamily("mars");
    for (const brand of BRANDS) {
      for (const mode of MODES) {
        const base = resolveSemanticColors(mode, { brandRamp: mars, neutralRamp: GREY });
        const vars = resolveSemanticColors(mode, { brandRamp: brand.ramp, neutralRamp: GREY });
        for (const name of Object.keys(vars)) {
          if (name.startsWith("--color-chart-") && vars[name] !== base[name]) {
            if (!CHART_BRAND_TOKENS.includes(name)) missing.add(name);
          }
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  it("leads with the brand: the primary button's step, or the nearest step to it that clears 3:1", () => {
    const failures = sweep((brand, mode, fail) => {
      const lead = refOf(mode, brand.ramp, "--color-chart-1");
      const primary = refOf(mode, brand.ramp, "--color-interactive-primary-default");
      if (lead.family !== "brand") fail(`slot 1 is ${lead.family}`);
      const { beds, slots } = palette(mode, brand.ramp);
      const clears = (hex: string) => Math.min(...beds.map((b) => contrastRatio(hex, b))) >= 3;
      if (!clears(slots[0]!)) fail(`slot 1 ${slots[0]} under 3:1`);
      if (lead.step !== primary.step && clears(brand.ramp[primary.step]!.hex)) {
        fail(`slot 1 moved off ${primary.step}, which already clears 3:1`);
      }
      for (const name of ["--color-chart-brand", "--color-chart-brand-1"]) {
        if (refOf(mode, brand.ramp, name).step !== lead.step) fail(`${name} is not slot 1`);
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("gives every series after the first one family in both modes, never a status hue or the brand's own", () => {
    const failures = sweep((brand, mode, fail) => {
      if (mode === "dark") return;
      const light = palette("light", brand.ramp).families.slice(1);
      const dark = palette("dark", brand.ramp).families.slice(1);
      if (light.join() !== dark.join()) fail(`families differ: ${light} / ${dark}`);
      if (new Set(light).size !== light.length) fail(`a family twice: ${light}`);
      for (const family of light) {
        if (CHART_STATUS_FAMILIES.includes(family)) fail(`${family} is a status hue`);
        if (family === brand.family) fail(`${family} is the brand's own`);
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("keeps neutrals to the last third, where a three-series chart never looks", () => {
    const from = Math.ceil((CHART_SLOT_COUNT * 2) / 3);
    const failures = sweep((brand, mode, fail) => {
      palette(mode, brand.ramp).families.forEach((family, i) => {
        if (CHART_NEUTRAL_FAMILIES.includes(family) && i < from) fail(`${family} in slot ${i + 1}`);
      });
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("draws each slot after the first inside its mode's band, at a similar place in both modes, as a hue", () => {
    const failures = sweep((brand, mode, fail) => {
      if (mode === "dark") return;
      const light = palette("light", brand.ramp);
      const dark = palette("dark", brand.ramp);
      for (let i = 1; i < CHART_SLOT_COUNT; i++) {
        for (const [m, p] of [
          ["light", light],
          ["dark", dark],
        ] as const) {
          const { L, C } = lch(p.slots[i]!);
          const [lo, hi] = CHART_GATES.band[m];
          if (L < lo || L > hi) fail(`${m} slot ${i + 1} ${p.slots[i]} lightness ${L.toFixed(3)}`);
          if (!CHART_NEUTRAL_FAMILIES.includes(p.families[i]!) && C < CHART_GATES.chroma) {
            fail(`${m} slot ${i + 1} ${p.slots[i]} chroma ${C.toFixed(3)}`);
          }
        }
        const drift = Math.abs(
          chartBandPlace(light.slots[i]!, "light") - chartBandPlace(dark.slots[i]!, "dark"),
        );
        if (drift > CHART_GATES.drift)
          fail(`slot ${i + 1} drifts ${drift.toFixed(2)} between modes`);
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("keeps every pair a chart can put side by side apart, for colour-blind and full-colour readers", () => {
    const failures = sweep((brand, mode, fail) => {
      const { slots } = palette(mode, brand.ramp);
      for (const [i, j] of chartTouchingPairs(CHART_SLOT_COUNT, CHART_DONUT_SLOTS)) {
        const [a, b] = [slots[i]!, slots[j]!];
        if (cvd(a, b) < CHART_GATES.cvd)
          fail(`${pairLabel(i, j, a, b)} ${cvd(a, b).toFixed(1)} under CVD`);
        if (deltaE(a, b) < CHART_GATES.normal)
          fail(`${pairLabel(i, j, a, b)} ${deltaE(a, b).toFixed(1)}`);
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("keeps Other apart from the slots it can sit beside", () => {
    // A folded donut ends on Other after slot 7 and wraps to slot 1; a stack
    // past the palette puts it after the last slot.
    const failures = sweep((brand, mode, fail) => {
      const { slots, other } = palette(mode, brand.ramp);
      for (const i of chartOtherNeighbours(CHART_SLOT_COUNT, CHART_DONUT_SLOTS)) {
        const s = slots[i]!;
        if (cvd(s, other) < CHART_GATES.cvd || deltaE(s, other) < CHART_GATES.normal) {
          fail(
            `slot ${i + 1} ${s} against Other ${other}: ${deltaE(s, other).toFixed(1)}, ${cvd(s, other).toFixed(1)} under CVD`,
          );
        }
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("has no two slots alike anywhere, for full-colour readers", () => {
    const failures = sweep((brand, mode, fail) => {
      const { slots } = palette(mode, brand.ramp);
      for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
          const d = deltaE(slots[i]!, slots[j]!);
          if (d < CHART_GATES.closest) fail(`slots ${i + 1} and ${j + 1}: ${d.toFixed(1)}`);
        }
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("chooses series colours against the default grey, so a neutral or its tint never repaints one", () => {
    const failures: string[] = [];
    for (const brand of ["mars", "aqua", "lime"]) {
      const ramp = getCoreFamily(brand);
      for (const mode of MODES) {
        const grey = palette(mode, ramp).families;
        for (const neutral of NEUTRAL_FAMILY_NAMES) {
          for (const strength of STRENGTHS) {
            const tinted = palette(mode, ramp, getNeutralRamp(neutral, strength)).families;
            if (tinted.join() !== grey.join())
              failures.push(`${brand} ${mode} ${neutral}@${strength}`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});

/* ── Branded palette ─────────────────────────────────────────────────────── */

describe("branded palette", () => {
  it("is four shades of the brand, the first of them slot 1", () => {
    const failures = sweep((brand, mode, fail) => {
      const steps = SHADES.map((name) => refOf(mode, brand.ramp, name));
      if (steps.some((s) => s.family !== "brand"))
        fail(`not all brand: ${steps.map((s) => s.family)}`);
      if (new Set(steps.map((s) => s.step)).size !== steps.length) fail("a shade twice");
      if (steps[0]!.step !== refOf(mode, brand.ramp, "--color-chart-1").step)
        fail("shade 1 is not slot 1");
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("keeps the shades a chart puts side by side apart, and none alike", () => {
    const failures = sweep((brand, mode, fail) => {
      const { shades } = palette(mode, brand.ramp);
      for (const [i, j] of BRAND_SHADE_PAIRS) {
        const [a, b] = [shades[i]!, shades[j]!];
        if (cvd(a, b) < CHART_GATES.cvd)
          fail(`${pairLabel(i, j, a, b)} ${cvd(a, b).toFixed(1)} under CVD`);
        if (deltaE(a, b) < CHART_GATES.normal)
          fail(`${pairLabel(i, j, a, b)} ${deltaE(a, b).toFixed(1)}`);
      }
      const d = deltaE(shades[1]!, shades[3]!);
      if (d < CHART_GATES.closest) fail(`shades 2 and 4: ${d.toFixed(1)}`);
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("shows every shade on the surface, as the brand's hue", () => {
    // A muted brand's ramp may not reach the first tier's chroma or surface
    // floors at both ends; it must still meet the last tier that keeps shades
    // apart.
    const lastApart = BRAND_SHADE_TIERS.map((t) => t.apart).lastIndexOf(true);
    const failures = sweep((brand, mode, fail) => {
      const gates = BRAND_SHADE_TIERS[brand.muted ? lastApart : 0]!;
      const { shades, surface } = palette(mode, brand.ramp);
      shades.slice(1).forEach((hex, i) => {
        if (contrastRatio(hex, surface) < gates.surface)
          fail(`shade ${i + 2} ${hex} lost on the surface`);
        if (lch(hex).C < gates.chroma) fail(`shade ${i + 2} ${hex} reads as grey`);
      });
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("keeps Other apart from the shades it can sit beside", () => {
    // Past four series, or a donut folded after its third slice.
    const failures = sweep((brand, mode, fail) => {
      const { shades, other } = palette(mode, brand.ramp);
      for (const i of chartOtherNeighbours(CHART_BRAND_SHADES, CHART_BRAND_SHADES)) {
        const s = shades[i]!;
        if (cvd(s, other) < CHART_GATES.cvd || deltaE(s, other) < CHART_GATES.normal) {
          fail(`shade ${i + 1} ${s} against Other ${other}`);
        }
      }
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });
});

/* ── Scales ──────────────────────────────────────────────────────────────── */

const SEQ = Array.from({ length: 7 }, (_, i) => `--color-chart-seq-${i + 1}`);
const DIV = Array.from({ length: 9 }, (_, i) => `--color-chart-div-${i + 1}`);
/** Index of the diverging midpoint in DIV. */
const MID = 4;
/** The fixed scales' hues. Diverging runs red (low) to blue (high). */
const SEQ_FAMILY = "aqua";
const DIV_FAMILIES = { low: "cinnabar", mid: "grey", high: "aqua" } as const;

/** The gates the search held each scale to, in both modes. */
const SCALE = {
  adjacent: 8, // ΔE, full colour, between neighbouring sequential steps
  adjacentCvd: 7, // ΔE, worst of protan and deutan, the same
  leastFromSurface: 5, // ΔE between the palest step and the chart surface
  strongContrast: 3, // the strongest step, or a diverging extreme, on the surface
  strongChroma: 0.09, // the strongest sequential step still carries its hue
  paleChroma: 0.02, // the palest is a tint, not a grey
  divAdjacent: 7, // ΔE between neighbouring diverging steps, midpoint included
  symmetry: 0.03, // OKLCH L between the arms' steps at the same distance from the midpoint
  armsCvd: 8, // ΔE under CVD between those steps
  innerArmsCvd: 5, // the same, for the two steps beside the midpoint
  midChroma: 0.02, // the midpoint, with the grey neutral
  midFromSurface: [3, 12], // ΔE: the midpoint recedes toward the surface but still shows
  outerChroma: 0.1, // the extremes read as their hue, not as black or white
} as const;

function scales(mode: Mode, neutralRamp: ColorRamp = GREY, brandRamp = getCoreFamily("mars")) {
  const vars = resolveSemanticColors(mode, { brandRamp, neutralRamp });
  const div = DIV.map((name) => vars[name]!);
  return {
    seq: SEQ.map((name) => vars[name]!),
    brandSeq: BRAND_SEQ.map((name) => vars[name]!),
    div,
    // Each arm from the midpoint outward.
    low: div.slice(0, MID).reverse(),
    high: div.slice(MID + 1),
    mid: div[MID]!,
    surface: vars["--color-surface-primary"]!,
  };
}

/** Lightness only falls (light mode) or only rises (dark mode) along `hexes`. */
function outward(hexes: string[], mode: Mode): boolean {
  const L = hexes.map((hex) => lch(hex).L);
  return L.every((l, i) => i === 0 || (mode === "light" ? l < L[i - 1]! : l > L[i - 1]!));
}

describe("chart scales", () => {
  it("draws the sequential scale in one hue, and the diverging scale in two around a neutral", () => {
    for (const mode of MODES) {
      const family = (name: string) => semanticColorMap[mode][name]!.split(".")[0];
      expect(SEQ.map(family), mode).toEqual(SEQ.map(() => SEQ_FAMILY));
      expect(DIV.map(family), mode).toEqual(
        DIV.map((_, i) =>
          i < MID ? DIV_FAMILIES.low : i === MID ? DIV_FAMILIES.mid : DIV_FAMILIES.high,
        ),
      );
    }
  });

  it("never borrows a status hue", () => {
    for (const family of [SEQ_FAMILY, DIV_FAMILIES.low, DIV_FAMILIES.high]) {
      expect(CHART_STATUS_FAMILIES, family).not.toContain(family);
    }
  });

  for (const mode of MODES) {
    describe(mode, () => {
      const { seq, low, high, mid, div, surface } = scales(mode);

      it("orders the sequential steps away from the surface", () => {
        // Light to dark on a light surface, dark to light on a dark one, and the
        // palest step never darker than a dark card, where it would read as a hole.
        expect(outward([surface, ...seq], mode), seq.join(" ")).toBe(true);
      });

      it("keeps each sequential step apart from the next, for colour-blind and full-colour readers", () => {
        for (let i = 1; i < seq.length; i++) {
          const pair = `seq ${i}↔${i + 1} (${seq[i - 1]}, ${seq[i]})`;
          expect(deltaE(seq[i - 1]!, seq[i]!), pair).toBeGreaterThanOrEqual(SCALE.adjacent);
          expect(cvd(seq[i - 1]!, seq[i]!), `${pair} under CVD`).toBeGreaterThanOrEqual(
            SCALE.adjacentCvd,
          );
        }
      });

      it("shows its palest step on the surface, draws its strongest at 3:1, and stays a hue", () => {
        expect(deltaE(seq[0]!, surface)).toBeGreaterThanOrEqual(SCALE.leastFromSurface);
        expect(contrastRatio(seq.at(-1)!, surface)).toBeGreaterThanOrEqual(SCALE.strongContrast);
        expect(lch(seq[0]!).C, "palest").toBeGreaterThanOrEqual(SCALE.paleChroma);
        expect(lch(seq.at(-1)!).C, "strongest").toBeGreaterThanOrEqual(SCALE.strongChroma);
      });

      it("grows both diverging arms away from a midpoint that sits between them and the surface", () => {
        expect(outward([surface, mid, ...low], mode), `low arm ${low.join(" ")}`).toBe(true);
        expect(outward([surface, mid, ...high], mode), `high arm ${high.join(" ")}`).toBe(true);
      });

      it("mirrors the arms in lightness, and keeps them apart for colour-blind readers", () => {
        low.forEach((a, k) => {
          const b = high[k]!;
          const pair = `div ${MID - k}↔${MID + k + 2} (${a}, ${b})`;
          expect(Math.abs(lch(a).L - lch(b).L), pair).toBeLessThanOrEqual(SCALE.symmetry);
          expect(cvd(a, b), `${pair} under CVD`).toBeGreaterThanOrEqual(
            k === 0 ? SCALE.innerArmsCvd : SCALE.armsCvd,
          );
        });
      });

      it("keeps each diverging step apart from the next, the midpoint included", () => {
        for (let i = 1; i < div.length; i++) {
          expect(deltaE(div[i - 1]!, div[i]!), `div ${i}↔${i + 1}`).toBeGreaterThanOrEqual(
            SCALE.divAdjacent,
          );
        }
      });

      it("sets the midpoint back toward the surface, as a grey", () => {
        expect(lch(mid).C).toBeLessThanOrEqual(SCALE.midChroma);
        const fromSurface = deltaE(mid, surface);
        expect(fromSurface).toBeGreaterThanOrEqual(SCALE.midFromSurface[0]);
        expect(fromSurface).toBeLessThanOrEqual(SCALE.midFromSurface[1]);
      });

      it("draws both diverging extremes at 3:1, still in their hues", () => {
        for (const end of [div[0]!, div.at(-1)!]) {
          expect(contrastRatio(end, surface), end).toBeGreaterThanOrEqual(SCALE.strongContrast);
          expect(lch(end).C, end).toBeGreaterThanOrEqual(SCALE.outerChroma);
        }
      });
    });
  }

  it("draws the brand scale in the brand, ordered away from the surface, its steps apart", () => {
    // A muted brand may need a later tier: neighbours closer, the hue fainter,
    // the strongest step still at 3:1.
    const failures = sweep((brand, mode, fail) => {
      const g = BRAND_SEQ_TIERS[brand.muted ? 2 : 0]!;
      const steps = BRAND_SEQ.map((name) => refOf(mode, brand.ramp, name));
      if (steps.some((s) => s.family !== "brand")) fail("not all brand");
      const { brandSeq: seq, surface } = palette(mode, brand.ramp);
      if (!outward([surface, ...seq], mode)) fail(`not ordered from the surface: ${seq.join(" ")}`);
      for (let i = 1; i < seq.length; i++) {
        const [a, b] = [seq[i - 1]!, seq[i]!];
        if (deltaE(a, b) < g.adjacent || cvd(a, b) < g.adjacentCvd)
          fail(`steps ${i}↔${i + 1} (${a}, ${b})`);
      }
      if (deltaE(seq[0]!, surface) < g.leastFromSurface)
        fail(`palest ${seq[0]} lost on the surface`);
      if (lch(seq[0]!).C < g.paleChroma) fail(`palest ${seq[0]} is a grey`);
      if (contrastRatio(seq.at(-1)!, surface) < g.strongContrast)
        fail(`strongest ${seq.at(-1)} under 3:1`);
      if (lch(seq.at(-1)!).C < g.strongChroma) fail(`strongest ${seq.at(-1)} lost its hue`);
    });
    expect(failures, failures.join("\n")).toEqual([]);
  });

  it("holds the surface-relative gates under every neutral and tint strength", () => {
    // The midpoint and the surface are both `grey.*`, so they follow the neutral
    // chosen in the Theme Builder while the arms don't. A tinted midpoint can't
    // stay under the grey's chroma gate, so here it need only stay well under
    // the arms' chroma: it must still read as no side. The brand scale is
    // chosen on the default grey, so it is held to its gates on every tint too.
    const failures: string[] = [];
    for (const mode of MODES) {
      for (const neutral of NEUTRAL_FAMILY_NAMES) {
        for (const strength of STRENGTHS) {
          const { seq, brandSeq, low, high, mid, div, surface } = scales(
            mode,
            getNeutralRamp(neutral, strength),
          );
          const at = `${mode} ${neutral}@${strength}`;
          const check = (ok: boolean, what: string) => ok || failures.push(`${at}: ${what}`);
          for (const [name, steps] of [
            ["sequential", seq],
            ["brand sequential", brandSeq],
          ] as const) {
            check(outward([surface, ...steps], mode), `${name} steps not ordered from the surface`);
            check(
              deltaE(steps[0]!, surface) >= SCALE.leastFromSurface,
              `${name} palest step lost on the surface`,
            );
          }
          check(outward([surface, mid, low[0]!], mode), "midpoint not between surface and low arm");
          check(
            outward([surface, mid, high[0]!], mode),
            "midpoint not between surface and high arm",
          );
          const fromSurface = deltaE(mid, surface);
          check(
            fromSurface >= SCALE.midFromSurface[0] && fromSurface <= SCALE.midFromSurface[1],
            `midpoint ${fromSurface.toFixed(1)} ΔE from the surface`,
          );
          check(
            Math.min(deltaE(mid, low[0]!), deltaE(mid, high[0]!)) >= SCALE.divAdjacent,
            "midpoint too close to an inner step",
          );
          check(
            lch(mid).C <= Math.min(lch(low[0]!).C, lch(high[0]!).C) / 2,
            `midpoint chroma ${lch(mid).C.toFixed(3)}`,
          );
          for (const end of [seq.at(-1)!, brandSeq.at(-1)!, div[0]!, div.at(-1)!]) {
            check(contrastRatio(end, surface) >= SCALE.strongContrast, `${end} under 3:1`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
