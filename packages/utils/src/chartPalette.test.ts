/**
 * The categorical chart palette, held to the checks it was chosen by.
 *
 * `--color-chart-1..14` are not hand-picked. A search over the core families
 * chose the set that keeps its closest pair furthest apart, then the order
 * that keeps every pair a chart can put side by side apart for colour-blind
 * readers, in both modes (CHARTS.md, "The palette"). The order is part of the
 * palette: neighbouring slots are what a stacked bar, a grouped bar or two
 * adjacent lines put side by side, and a donut's last slice touches its first.
 * Reordering the slots, or moving one a step, can quietly break a colour-blind
 * reader's ability to tell two series apart, which no screenshot shows.
 *
 * The scales, `--color-chart-seq-1..7` and `--color-chart-div-1..9`, came out
 * of the same kind of search with its own gates ("Scales" below). They carry
 * magnitude rather than identity, so what they must keep is order: every step
 * further from the surface than the last, each step apart from the next, and
 * a diverging scale's two arms apart from each other at every distance from
 * its midpoint.
 *
 * The maths: OKLab distance ×100 ("ΔE"), under protanopia and deuteranopia as
 * simulated by Machado, Oliveira and Fernandes (2009) at full severity, applied
 * in linear sRGB. The thresholds are calibrated to that model.
 */
import { describe, expect, it } from "vitest";
import type { ColorRamp } from "./colorGeneration.js";
import { NEUTRAL_FAMILY_NAMES } from "./coreColors.js";
import { getCoreFamily } from "./families.js";
import {
  DEFAULT_NEUTRAL_TINT,
  MAX_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  getNeutralRamp,
} from "./neutralGeneration.js";
import { resolveSemanticColors } from "./semanticResolve.js";
import { semanticColorMap } from "./semanticColorMap.js";
import { contrastRatio } from "./contrast.js";

const MODES = ["light", "dark"] as const;
const SLOTS = Array.from({ length: 14 }, (_, i) => `--color-chart-${i + 1}`);

/** The hue each slot carries, in order. Changing this needs the whole palette re-validated. */
const FAMILIES = [
  "aqua",
  "meteor",
  "passion",
  "scooter",
  "emerald",
  "lime",
  "cinnabar",
  "malachite",
  "violet",
  "eggplant",
  "lapis",
  "waterloo",
  "dove",
  "purple",
];
/** Tinted neutrals. They may fill late slots; they read as greys by design, so the chroma floor skips them. */
const NEUTRAL_FAMILIES = ["waterloo", "dove"];
/** charts-core's DONUT_SLOTS: a donut keeps this many slices, the last of them Other once it folds. */
const DONUT_SLOTS = 8;
/** Families that carry status meaning, which a series must never impersonate. */
const STATUS_FAMILIES = ["lima", "cerulean", "caribbean", "candlelight", "cerise", "crimson"];

const BAND = { light: [0.43, 0.78], dark: [0.48, 0.7] } as const; // OKLCH L
const CHROMA_FLOOR = 0.1;
const CVD_TARGET = 8; // ΔE, worst of protan and deutan, adjacent slots
const NORMAL_FLOOR = 15; // ΔE, unsimulated, adjacent slots
const CLOSEST_FLOOR = 12; // ΔE, unsimulated, any two slots in the palette
const DRIFT_MAX = 0.3; // a slot's place in its mode's lightness band, light against dark

const MACHADO = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
} as const;

const toLinear = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];

function oklab([r, g, b]: [number, number, number]): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function simulate(rgb: [number, number, number], kind: keyof typeof MACHADO) {
  const clamp = (c: number) => Math.max(0, Math.min(1, c));
  return MACHADO[kind].map((row) =>
    clamp(row[0]! * rgb[0] + row[1]! * rgb[1] + row[2]! * rgb[2]),
  ) as [number, number, number];
}

function deltaE(a: string, b: string, kind?: keyof typeof MACHADO): number {
  const A = oklab(kind ? simulate(toLinear(a), kind) : toLinear(a));
  const B = oklab(kind ? simulate(toLinear(b), kind) : toLinear(b));
  return 100 * Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

const lch = (hex: string) => {
  const [L, a, b] = oklab(toLinear(hex));
  return { L, C: Math.hypot(a, b) };
};

function palette(mode: (typeof MODES)[number]) {
  const vars = resolveSemanticColors(mode, {
    brandRamp: getCoreFamily("mars"),
    neutralRamp: getCoreFamily("grey"),
  });
  return {
    slots: SLOTS.map((name) => vars[name]!),
    surface: vars["--color-surface-primary"]!,
    other: vars["--color-chart-other"]!,
  };
}

const cvd = (a: string, b: string) => Math.min(deltaE(a, b, "protan"), deltaE(a, b, "deutan"));

/** Pairs a chart can put side by side, as 0-based slot indexes. */
function touchingPairs(count: number): [number, number][] {
  const pairs = new Map<string, [number, number]>();
  const add = (i: number, j: number) => pairs.set(`${i},${j}`, [i, j]);
  for (let i = 0; i < count - 1; i++) add(i, i + 1); // neighbours in a stack, a group or a legend
  for (let k = 2; k < DONUT_SLOTS; k++) add(0, k); // a donut of k + 1 slices: its last touches its first
  add(0, 2); // the first three, pairwise: lines that cross
  add(1, 2);
  return [...pairs.values()];
}

describe("chart palette", () => {
  it("keeps its hues in their fixed order, in both modes", () => {
    for (const mode of MODES) {
      const families = SLOTS.map((name) => semanticColorMap[mode][name]!.split(".")[0]);
      expect(families, mode).toEqual(FAMILIES);
    }
  });

  it("keeps neutrals to the last third, where a three-series chart never looks", () => {
    FAMILIES.forEach((family, i) => {
      if (NEUTRAL_FAMILIES.includes(family)) {
        expect(i, family).toBeGreaterThanOrEqual(Math.ceil((FAMILIES.length * 2) / 3));
      }
    });
  });

  it("draws each slot at a similar place in both modes' lightness bands", () => {
    const light = palette("light").slots;
    const dark = palette("dark").slots;
    const place = (hex: string, mode: (typeof MODES)[number]) =>
      (lch(hex).L - BAND[mode][0]) / (BAND[mode][1] - BAND[mode][0]);
    light.forEach((hex, i) => {
      expect(Math.abs(place(hex, "light") - place(dark[i]!, "dark")), SLOTS[i]).toBeLessThanOrEqual(
        DRIFT_MAX,
      );
    });
  });

  it("never borrows a status hue or the default brand", () => {
    for (const family of FAMILIES) {
      expect(STATUS_FAMILIES, family).not.toContain(family);
      expect(family).not.toBe("mars");
    }
  });

  for (const mode of MODES) {
    describe(mode, () => {
      const { slots, surface, other } = palette(mode);

      it("sits inside the mode's lightness band, with enough chroma to read as a hue", () => {
        slots.forEach((hex, i) => {
          const { L, C } = lch(hex);
          expect(L, `${hex} lightness`).toBeGreaterThanOrEqual(BAND[mode][0]);
          expect(L, `${hex} lightness`).toBeLessThanOrEqual(BAND[mode][1]);
          if (!NEUTRAL_FAMILIES.includes(FAMILIES[i]!)) {
            expect(C, `${hex} chroma`).toBeGreaterThanOrEqual(CHROMA_FLOOR);
          }
        });
      });

      it("keeps every pair a chart can put side by side apart, for colour-blind and full-colour readers", () => {
        for (const [i, j] of touchingPairs(slots.length)) {
          const [a, b] = [slots[i]!, slots[j]!];
          const pair = `slots ${i + 1}↔${j + 1} (${a}, ${b})`;
          expect(cvd(a, b), `${pair} under CVD`).toBeGreaterThanOrEqual(CVD_TARGET);
          expect(deltaE(a, b), pair).toBeGreaterThanOrEqual(NORMAL_FLOOR);
        }
      });

      it("keeps Other apart from the slots it can sit beside", () => {
        // A folded donut ends on Other after slot 7 and wraps to slot 1; a stack
        // past the palette puts it after the last slot.
        for (const i of [0, DONUT_SLOTS - 2, slots.length - 1]) {
          expect(cvd(slots[i]!, other), `slot ${i + 1} against Other`).toBeGreaterThanOrEqual(
            CVD_TARGET,
          );
          expect(deltaE(slots[i]!, other), `slot ${i + 1} against Other`).toBeGreaterThanOrEqual(
            NORMAL_FLOOR,
          );
        }
      });

      it("has no two slots alike anywhere, for full-colour readers", () => {
        for (let i = 0; i < slots.length; i++) {
          for (let j = i + 1; j < slots.length; j++) {
            expect(
              deltaE(slots[i]!, slots[j]!),
              `slots ${i + 1} and ${j + 1}`,
            ).toBeGreaterThanOrEqual(CLOSEST_FLOOR);
          }
        }
      });

      it("draws slot 1 at 3:1 against the chart surface", () => {
        expect(contrastRatio(slots[0]!, surface)).toBeGreaterThanOrEqual(3);
      });
    });
  }
});

/* ── Scales ──────────────────────────────────────────────────────────────── */

const SEQ = Array.from({ length: 7 }, (_, i) => `--color-chart-seq-${i + 1}`);
const DIV = Array.from({ length: 9 }, (_, i) => `--color-chart-div-${i + 1}`);
/** Index of the diverging midpoint in DIV. */
const MID = 4;
/** The scales' hues. Sequential is slot 1's; diverging runs red (low) to blue (high). */
const SEQ_FAMILY = "aqua";
const DIV_FAMILIES = { low: "cinnabar", mid: "grey", high: "aqua" } as const;
const STRENGTHS = [MIN_NEUTRAL_TINT, DEFAULT_NEUTRAL_TINT, MAX_NEUTRAL_TINT];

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

function scales(mode: (typeof MODES)[number], neutralRamp: ColorRamp = getCoreFamily("grey")) {
  const vars = resolveSemanticColors(mode, { brandRamp: getCoreFamily("mars"), neutralRamp });
  const div = DIV.map((name) => vars[name]!);
  return {
    seq: SEQ.map((name) => vars[name]!),
    div,
    // Each arm from the midpoint outward.
    low: div.slice(0, MID).reverse(),
    high: div.slice(MID + 1),
    mid: div[MID]!,
    surface: vars["--color-surface-primary"]!,
  };
}

/** Lightness only falls (light mode) or only rises (dark mode) along `hexes`. */
function outward(hexes: string[], mode: (typeof MODES)[number]): boolean {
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

  it("never borrows a status hue or the default brand", () => {
    for (const family of [SEQ_FAMILY, DIV_FAMILIES.low, DIV_FAMILIES.high]) {
      expect(STATUS_FAMILIES, family).not.toContain(family);
      expect(family).not.toBe("mars");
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

  it("holds the surface-relative gates under every neutral and tint strength", () => {
    // The midpoint and the surface are both `grey.*`, so they follow the neutral
    // chosen in the Theme Builder while the arms don't. A tinted midpoint can't
    // stay under the grey's chroma gate, so here it need only stay well under
    // the arms' chroma: it must still read as no side.
    const failures: string[] = [];
    for (const mode of MODES) {
      for (const neutral of NEUTRAL_FAMILY_NAMES) {
        for (const strength of STRENGTHS) {
          const { seq, low, high, mid, div, surface } = scales(
            mode,
            getNeutralRamp(neutral, strength),
          );
          const at = `${mode} ${neutral}@${strength}`;
          const check = (ok: boolean, what: string) => ok || failures.push(`${at}: ${what}`);
          check(outward([surface, ...seq], mode), "sequential steps not ordered from the surface");
          check(
            deltaE(seq[0]!, surface) >= SCALE.leastFromSurface,
            "palest step lost on the surface",
          );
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
          for (const end of [seq.at(-1)!, div[0]!, div.at(-1)!]) {
            check(contrastRatio(end, surface) >= SCALE.strongContrast, `${end} under 3:1`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
