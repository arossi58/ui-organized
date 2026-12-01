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
 * The maths: OKLab distance ×100 ("ΔE"), under protanopia and deuteranopia as
 * simulated by Machado, Oliveira and Fernandes (2009) at full severity, applied
 * in linear sRGB. The thresholds are calibrated to that model.
 */
import { describe, expect, it } from "vitest";
import { getCoreFamily } from "./families.js";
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
