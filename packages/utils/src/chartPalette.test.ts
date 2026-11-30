/**
 * The categorical chart palette, held to the checks it was chosen by.
 *
 * `--color-chart-1..8` are not hand-picked. They were snapped onto the core
 * families nearest a validated reference palette, then nudged until every
 * check below passed in both modes (CHARTS.md, "The palette"). The order is
 * part of the palette: neighbouring slots are what a stacked bar, a grouped
 * bar or two adjacent lines put side by side, so the separation is measured
 * between neighbours. Reordering the slots, or moving one a step, can quietly
 * break a colour-blind reader's ability to tell two series apart, which no
 * screenshot shows.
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
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `--color-chart-${n}`);

/** The hue each slot carries, in order. Changing this needs the whole palette re-validated. */
const FAMILIES = [
  "aqua",
  "meteor",
  "scooter",
  "dough",
  "passion",
  "malachite",
  "lapis",
  "cinnabar",
];
/** Families that carry status meaning, which a series must never impersonate. */
const STATUS_FAMILIES = ["lima", "cerulean", "caribbean", "candlelight", "cerise", "crimson"];

const BAND = { light: [0.43, 0.78], dark: [0.48, 0.7] } as const; // OKLCH L
const CHROMA_FLOOR = 0.1;
const CVD_TARGET = 8; // ΔE, worst of protan and deutan, adjacent slots
const NORMAL_FLOOR = 15; // ΔE, unsimulated, adjacent slots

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
  return { slots: SLOTS.map((name) => vars[name]!), surface: vars["--color-surface-primary"]! };
}

describe("chart palette", () => {
  it("keeps its hues in their fixed order, in both modes", () => {
    for (const mode of MODES) {
      const families = SLOTS.map((name) => semanticColorMap[mode][name]!.split(".")[0]);
      expect(families, mode).toEqual(FAMILIES);
    }
  });

  it("never borrows a status hue or the default brand", () => {
    for (const family of FAMILIES) {
      expect(STATUS_FAMILIES, family).not.toContain(family);
      expect(family).not.toBe("mars");
    }
  });

  for (const mode of MODES) {
    describe(mode, () => {
      const { slots, surface } = palette(mode);

      it("sits inside the mode's lightness band, with enough chroma to read as a hue", () => {
        for (const hex of slots) {
          const { L, C } = lch(hex);
          expect(L, `${hex} lightness`).toBeGreaterThanOrEqual(BAND[mode][0]);
          expect(L, `${hex} lightness`).toBeLessThanOrEqual(BAND[mode][1]);
          expect(C, `${hex} chroma`).toBeGreaterThanOrEqual(CHROMA_FLOOR);
        }
      });

      it("keeps neighbours apart for colour-blind and full-colour readers", () => {
        for (let i = 0; i < slots.length - 1; i++) {
          const [a, b] = [slots[i]!, slots[i + 1]!];
          const cvd = Math.min(deltaE(a, b, "protan"), deltaE(a, b, "deutan"));
          expect(cvd, `slots ${i + 1}↔${i + 2} (${a}, ${b}) under CVD`).toBeGreaterThanOrEqual(
            CVD_TARGET,
          );
          expect(deltaE(a, b), `slots ${i + 1}↔${i + 2} (${a}, ${b})`).toBeGreaterThanOrEqual(
            NORMAL_FLOOR,
          );
        }
      });

      it("keeps the first three apart pairwise, for charts where any two can touch", () => {
        for (const [i, j] of [
          [0, 1],
          [0, 2],
          [1, 2],
        ] as const) {
          const [a, b] = [slots[i]!, slots[j]!];
          expect(Math.min(deltaE(a, b, "protan"), deltaE(a, b, "deutan"))).toBeGreaterThanOrEqual(
            CVD_TARGET,
          );
          expect(deltaE(a, b)).toBeGreaterThanOrEqual(NORMAL_FLOOR);
        }
      });

      it("draws slot 1 at 3:1 against the chart surface", () => {
        expect(contrastRatio(slots[0]!, surface)).toBeGreaterThanOrEqual(3);
      });
    });
  }
});
