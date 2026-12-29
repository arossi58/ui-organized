/**
 * The chart palette's checks, and the searches that choose colours by them.
 *
 * Slot 1 of the categorical palette is the theme's brand colour, so the other
 * thirteen slots can't be fixed: a brand clashes with some fixed hue for almost
 * every family (the default, mars, sits ΔE 6.3 from the old slot 2 in dark
 * mode, and a cinnabar brand *is* the old slot 7). `chartSlotsFor` chooses
 * slots 2 to 14 for a brand: it starts from the palette the original search
 * chose (`CHART_BASE_PALETTE`), drops what clashes with the brand, fills the
 * gaps from the other core families, and orders the result so every pair a
 * chart can put side by side stays apart. The checks are the ones that search
 * used (CHARTS.md, "The palette"); `chartPalette.test.ts` re-runs them.
 *
 * The branded palette (`--color-chart-brand-1..4`) and its sequential scale
 * (`--color-chart-brand-seq-1..7`) are shades of the brand ramp, chosen by
 * `pickBrandShades` and `pickBrandSequential`.
 *
 * The maths: OKLab distance ×100 ("ΔE"), under protanopia and deuteranopia as
 * simulated by Machado, Oliveira and Fernandes (2009) at full severity, applied
 * in linear sRGB. The thresholds are calibrated to that model.
 */

import type { ColorRamp } from "./colorGeneration.js";
import { BRAND_FAMILY_NAMES, CORE_STEPS, getAuthoredFamily } from "./coreColors.js";
import { contrastRatio } from "./contrast.js";

export type ChartMode = "light" | "dark";
const MODES: readonly ChartMode[] = ["light", "dark"];

/** A colour in each mode. */
export interface ModePair {
  light: string;
  dark: string;
}

/** Categorical slots. A fifteenth series takes `--color-chart-other`. */
export const CHART_SLOT_COUNT = 14;
/** Slices a donut keeps before the rest fold into Other (charts-core's `DONUT_SLOTS`). */
export const CHART_DONUT_SLOTS = 8;
/** Shades in the branded palette. A fifth series takes `--color-chart-other`. */
export const CHART_BRAND_SHADES = 4;
/** Steps in a sequential scale. */
export const CHART_SEQ_STEPS = 7;

/**
 * The chart tokens a theme's brand drives: every series slot (slot 1 is the
 * brand and the rest are chosen for it), Other (which steps away from slot 1),
 * the brand token, and the brand palette with its scale. A page that swaps the
 * brand at runtime sets all of them, not just `--brand-*`.
 *
 * Each of this module's values built by a call at load is marked pure: utils
 * ships as one file, so a bundler would otherwise keep the call in every app
 * that imports anything from it (the charts' smoke budgets caught that).
 */
export const CHART_BRAND_TOKENS: readonly string[] = /* @__PURE__ */ (() => [
  ...Array.from({ length: CHART_SLOT_COUNT }, (_, i) => `--color-chart-${i + 1}`),
  "--color-chart-other",
  "--color-chart-brand",
  ...Array.from({ length: CHART_BRAND_SHADES }, (_, i) => `--color-chart-brand-${i + 1}`),
  ...Array.from({ length: CHART_SEQ_STEPS }, (_, i) => `--color-chart-brand-seq-${i + 1}`),
])();

/** The gates the categorical palette is held to, in OKLab ΔE ×100 unless noted. */
export const CHART_GATES = {
  /** OKLCH L each slot sits within, per mode. */
  band: { light: [0.43, 0.78], dark: [0.48, 0.7] } as Record<ChartMode, readonly [number, number]>,
  /** OKLCH chroma a hue needs to read as one. The neutrals skip it. */
  chroma: 0.1,
  /** Worst of protan and deutan, between slots a chart puts side by side. */
  cvd: 8,
  /** Full colour vision, the same pairs. */
  normal: 15,
  /** Full colour vision, any two slots in the palette. */
  closest: 12,
  /** How far a slot's place in its mode's band may differ between modes. */
  drift: 0.3,
} as const;

/** Families that carry status meaning, which a series must never impersonate. */
export const CHART_STATUS_FAMILIES: readonly string[] = [
  "lima",
  "cerulean",
  "caribbean",
  "candlelight",
  "cerise",
  "crimson",
];

/** Tinted neutrals the palette may use, in its last third only. */
export const CHART_NEUTRAL_FAMILIES: readonly string[] = ["waterloo", "dove"];

/**
 * The palette the original search chose (2026-11), as family, light step, dark
 * step. It's where `chartSlotsFor` starts, so a brand keeps as much of it, in
 * as much of its order, as its own colour allows.
 */
export const CHART_BASE_PALETTE: readonly (readonly [string, string, string])[] = [
  ["aqua", "1200", "1300"],
  ["meteor", "1300", "1400"],
  ["passion", "1100", "1000"],
  ["scooter", "1100", "1300"],
  ["emerald", "1700", "1700"],
  ["lime", "1400", "1500"],
  ["cinnabar", "1400", "1400"],
  ["malachite", "1400", "1500"],
  ["violet", "1100", "1100"],
  ["eggplant", "1400", "1400"],
  ["lapis", "1100", "1100"],
  ["waterloo", "1500", "1400"],
  ["dove", "1000", "1000"],
  ["purple", "900", "900"],
];

/* ── Colour maths ────────────────────────────────────────────────────────── */

type Vec3 = [number, number, number];
type Vision = "protan" | "deutan";

const MACHADO: Record<Vision, readonly Vec3[]> = {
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
};

function toLinear(hex: string): Vec3 {
  return [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Vec3;
}

function oklab([r, g, b]: Vec3): Vec3 {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function simulate(rgb: Vec3, kind: Vision): Vec3 {
  const clamp = (c: number) => Math.max(0, Math.min(1, c));
  return MACHADO[kind].map((row) =>
    clamp(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]),
  ) as Vec3;
}

const distance = (a: Vec3, b: Vec3) => 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A colour's OKLab coordinates with full colour vision, protanopia and deuteranopia. */
type Labs = [Vec3, Vec3, Vec3];
const labCache = new Map<string, Labs>();

/** `Labs` for a `#rrggbb`, cached: the searches compare the same few hundred colours many times. */
function labsOf(hex: string): Labs {
  const key = hex.toLowerCase();
  let labs = labCache.get(key);
  if (!labs) {
    const lin = toLinear(key);
    labs = [oklab(lin), oklab(simulate(lin, "protan")), oklab(simulate(lin, "deutan"))];
    // Bounded: a colour picker dragged across a custom brand makes new ramps.
    if (labCache.size >= 8192) labCache.clear();
    labCache.set(key, labs);
  }
  return labs;
}

/** Remember `make()` under `key` in `cache`, which is emptied when it grows past `limit`. */
function remember<T>(cache: Map<string, T>, key: string, make: () => T, limit = 512): T {
  const known = cache.get(key);
  if (known !== undefined) return known;
  const made = make();
  if (cache.size >= limit) cache.clear();
  cache.set(key, made);
  return made;
}

/** A ramp's identity for a cache key: its colours, step by step. */
const rampKey = (ramp: ColorRamp) => CORE_STEPS.map((step) => ramp[step]?.hex ?? "").join();

/** OKLab ΔE ×100 between two `#rrggbb` colours, as seen with full colour vision or `kind`. */
export function chartDeltaE(a: string, b: string, kind?: Vision): number {
  const i = kind === "protan" ? 1 : kind === "deutan" ? 2 : 0;
  return distance(labsOf(a)[i], labsOf(b)[i]);
}

/** The worse of the protan and deutan ΔE: how far apart two colours stay for a colour-blind reader. */
export function chartCvdDeltaE(a: string, b: string): number {
  return Math.min(chartDeltaE(a, b, "protan"), chartDeltaE(a, b, "deutan"));
}

/** OKLCH lightness and chroma. */
export function chartLch(hex: string): { L: number; C: number } {
  const [L, a, b] = labsOf(hex)[0];
  return { L, C: Math.hypot(a, b) };
}

/** Where a colour sits in a mode's lightness band, 0 at its dark end and 1 at its light end. */
export function chartBandPlace(hex: string, mode: ChartMode): number {
  const [lo, hi] = CHART_GATES.band[mode];
  return (chartLch(hex).L - lo) / (hi - lo);
}

/** Whether two colours are far enough apart to sit side by side. */
const apart = (a: string, b: string): boolean =>
  chartDeltaE(a, b) >= CHART_GATES.normal && chartCvdDeltaE(a, b) >= CHART_GATES.cvd;

/**
 * Pairs a chart can put side by side, as 0-based slot indexes: neighbours (a
 * stack, a group, a legend), slot 1 against each slot a donut's last slice can
 * be (it touches the first), and the first three pairwise (lines that cross).
 */
export function chartTouchingPairs(
  count: number,
  donutSlots: number = CHART_DONUT_SLOTS,
): [number, number][] {
  const pairs = new Map<string, [number, number]>();
  const add = (i: number, j: number) => {
    if (j < count) pairs.set(`${i},${j}`, [i, j]);
  };
  for (let i = 0; i < count - 1; i++) add(i, i + 1);
  for (let k = 2; k < donutSlots; k++) add(0, k);
  add(0, 2);
  add(1, 2);
  return [...pairs.values()];
}

/**
 * Slots Other can sit beside: slot 1 (a folded donut wraps to it), the last
 * slot a folded donut keeps, and the last slot (a stack past the palette).
 */
export function chartOtherNeighbours(
  count: number,
  donutSlots: number = CHART_DONUT_SLOTS,
): number[] {
  return [...new Set([0, Math.min(donutSlots, count) - 2, count - 1])].filter((i) => i >= 0);
}

/* ── Slots 2 to 14 for a brand ───────────────────────────────────────────── */

/** A palette slot: a core family at a step per mode. */
export interface ChartSlot {
  family: string;
  light: string;
  dark: string;
}

interface Candidate extends ChartSlot {
  neutral: boolean;
  /** Its place in `CHART_BASE_PALETTE`, or -1. */
  base: number;
  hex: ModePair;
}

interface Pool {
  candidates: Candidate[];
  /** Worst-of-both-modes ΔE between candidates i and j, full colour, at `i * n + j`. */
  normal: Float64Array;
  /** The same under colour-blind simulation. */
  cvd: Float64Array;
}

let pool: Pool | undefined;

/** Every family-and-step pair a slot may take, and the distances between them. Built once. */
function candidatePool(): Pool {
  if (pool) return pool;
  const families = [
    ...BRAND_FAMILY_NAMES.filter((f) => !CHART_STATUS_FAMILIES.includes(f)),
    ...CHART_NEUTRAL_FAMILIES,
  ];
  const candidates: Candidate[] = [];
  for (const family of families) {
    const ramp = getAuthoredFamily(family);
    const neutral = CHART_NEUTRAL_FAMILIES.includes(family);
    const fits = (hex: string, mode: ChartMode) => {
      const { L, C } = chartLch(hex);
      const [lo, hi] = CHART_GATES.band[mode];
      return L >= lo && L <= hi && (neutral || C >= CHART_GATES.chroma);
    };
    for (const light of CORE_STEPS) {
      const lightHex = ramp[light]?.hex;
      if (!lightHex || !fits(lightHex, "light")) continue;
      for (const dark of CORE_STEPS) {
        const darkHex = ramp[dark]?.hex;
        if (!darkHex || !fits(darkHex, "dark")) continue;
        const drift = Math.abs(chartBandPlace(lightHex, "light") - chartBandPlace(darkHex, "dark"));
        if (drift > CHART_GATES.drift) continue;
        const base = CHART_BASE_PALETTE.findIndex(
          ([f, l, d]) => f === family && l === light && d === dark,
        );
        candidates.push({
          family,
          light,
          dark,
          neutral,
          base,
          hex: { light: lightHex, dark: darkHex },
        });
      }
    }
  }
  const n = candidates.length;
  const views = candidates.map((c) => viewsOf(c.hex));
  const normal = new Float64Array(n * n);
  const cvd = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [dn, dc] = separation(views[i]!, views[j]!);
      normal[i * n + j] = normal[j * n + i] = dn;
      cvd[i * n + j] = cvd[j * n + i] = dc;
    }
  }
  pool = { candidates, normal, cvd };
  return pool;
}

type Views = Record<ChartMode, Labs>;

/** A colour pair's OKLab coordinates as seen with full colour vision, protanopia and deuteranopia. */
function viewsOf(hex: ModePair): Views {
  return { light: labsOf(hex.light), dark: labsOf(hex.dark) };
}

/** Full-colour and colour-blind ΔE between two colour pairs, each the worse of the two modes. */
function separation(a: Views, b: Views): [number, number] {
  let normal = Infinity;
  let cvd = Infinity;
  for (const mode of MODES) {
    const [an, ap, ad] = a[mode];
    const [bn, bp, bd] = b[mode];
    normal = Math.min(normal, distance(an, bn));
    cvd = Math.min(cvd, distance(ap, bp), distance(ad, bd));
  }
  return [normal, cvd];
}

/** At each step of the fill, how many of the furthest candidates to try. */
const FILL_BRANCH = 3;
/** A bound on the ordering search, which a hopeless set would otherwise explore at length. */
const ORDER_BUDGET = 50_000;
/** How many colours too near the brand (or neutral) a set starts out allowed. */
const LATE_CAP = 4;
/** How many of the nearby sets to try ordering, at each number of colours given up. */
const VARIANTS_TRIED = 6;

/**
 * Slots 2 to 14 for a brand, or null if no set and order passes the checks.
 *
 * `brand` is slot 1 in each mode and `other` is `--color-chart-other`.
 * `exclude` names families to leave out: the brand's own, so a series never
 * reads as a second brand colour.
 */
export function searchChartSlots(
  brand: ModePair,
  other: ModePair,
  exclude: readonly string[] = [],
): ChartSlot[] | null {
  const { candidates, normal, cvd } = candidatePool();
  const n = candidates.length;
  const allowed = (k: number) => !exclude.includes(candidates[k]!.family);
  const brandViews = viewsOf(brand);
  const otherViews = viewsOf(other);
  const toBrand = candidates.map((c) => separation(viewsOf(c.hex), brandViews));
  const toOther = candidates.map((c) => separation(viewsOf(c.hex), otherViews));
  const slotsNeeded = CHART_SLOT_COUNT - 1;

  /** The closest any of `set` comes to the brand or to each other. */
  const closestOf = (set: readonly number[]): number => {
    let min = Infinity;
    for (let a = 0; a < set.length; a++) {
      min = Math.min(min, toBrand[set[a]!]![0]);
      for (let b = a + 1; b < set.length; b++) min = Math.min(min, normal[set[a]! * n + set[b]!]!);
    }
    return min;
  };
  const closestTo = (k: number, set: readonly number[]): number => {
    let min = toBrand[k]![0];
    for (const q of set) min = Math.min(min, normal[q * n + k]!);
    return min;
  };

  // A colour too near the brand, or a neutral, can't take slots 2 to 8: a
  // donut's last slice touches slot 1, and neutrals stay in the last third. So
  // it must fit in slots 9 to 14 with the others like it, none beside another
  // it collides with. Capping how many a set holds keeps that solvable.
  const lateOnly = (k: number) =>
    candidates[k]!.neutral ||
    toBrand[k]![0] < CHART_GATES.normal ||
    toBrand[k]![1] < CHART_GATES.cvd;
  const lateCount = (set: readonly number[]) => set.filter(lateOnly).length;

  // 2. Fill the gaps with the candidates that keep the set most spread.
  const fill = (start: readonly number[], lateCap: number): number[] | null => {
    // Assigned in `grow`, so typed by assertion: TypeScript would narrow it to null.
    let best = null as number[] | null;
    let bestMin = -1;
    const grow = (set: number[], min: number, late: number): void => {
      if (set.length === slotsNeeded) {
        if (min > bestMin) [best, bestMin] = [[...set], min];
        return;
      }
      const used = new Set(set.map((k) => candidates[k]!.family));
      const options: [number, number][] = [];
      for (let k = 0; k < n; k++) {
        if (!allowed(k) || used.has(candidates[k]!.family)) continue;
        if (lateOnly(k) && late >= lateCap) continue;
        const d = closestTo(k, set);
        if (d >= CHART_GATES.closest && d > bestMin) options.push([d, k]);
      }
      options.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      for (const [d, k] of options.slice(0, FILL_BRANCH)) {
        set.push(k);
        grow(set, Math.min(min, d), late + (lateOnly(k) ? 1 : 0));
        set.pop();
      }
    };
    grow([...start], start.length ? closestOf(start) : Infinity, lateCount(start));
    return best;
  };

  // 3. Order a set: the highest colour-blind floor it can hold, today's order first.
  const rank = (k: number) => {
    const base = CHART_BASE_PALETTE.findIndex(([f]) => f === candidates[k]!.family);
    return base < 0 ? CHART_BASE_PALETTE.length : base;
  };
  const neutralFrom = Math.ceil((CHART_SLOT_COUNT * 2) / 3);
  const otherSlots = new Set(chartOtherNeighbours(CHART_SLOT_COUNT).filter((i) => i > 0));
  const order = (set: readonly number[], floor: number): number[] | null => {
    const items = [...set].sort((a, b) => rank(a) - rank(b) || a - b);
    let nodes = 0;
    const seq: number[] = []; // slot index p holds seq[p - 1]; slot 0 is the brand
    const used = new Set<number>();
    const ok = (k: number, prev: number | "brand") => {
      const [dn, dc] = prev === "brand" ? toBrand[k]! : [normal[prev * n + k]!, cvd[prev * n + k]!];
      return dc >= floor && dn >= CHART_GATES.normal;
    };
    const place = (): boolean => {
      if (++nodes > ORDER_BUDGET) return false;
      const p = seq.length + 1;
      if (p === CHART_SLOT_COUNT) return true;
      for (const k of items) {
        if (used.has(k)) continue;
        if (candidates[k]!.neutral && p < neutralFrom) continue;
        if (!ok(k, p === 1 ? "brand" : seq[p - 2]!)) continue; // its neighbour
        if (p >= 2 && p < CHART_DONUT_SLOTS && !ok(k, "brand")) continue; // a donut's wrap
        if (p === 2 && !ok(k, seq[0]!)) continue; // the first three, pairwise
        if (otherSlots.has(p)) {
          const [dn, dc] = toOther[k]!;
          if (dc < CHART_GATES.cvd || dn < CHART_GATES.normal) continue;
        }
        used.add(k);
        seq.push(k);
        if (place()) return true;
        seq.pop();
        used.delete(k);
      }
      return false;
    };
    return place() ? seq : null;
  };
  const ordered = (set: readonly number[]): number[] | null => {
    for (let floor = 11; floor >= CHART_GATES.cvd; floor--) {
      const seq = order(set, floor);
      if (seq) return seq;
    }
    return null;
  };

  // 1. Today's palette, less what is too close to the brand, then the sets
  // near it, most spread first: the refill, then with one kept colour given
  // up, then two. The first that orders wins.
  for (let lateCap = LATE_CAP; lateCap <= CHART_SLOT_COUNT - CHART_DONUT_SLOTS; lateCap++) {
    let kept = candidates
      .map((c, k) => (c.base >= 0 && allowed(k) && toBrand[k]![0] >= CHART_GATES.closest ? k : -1))
      .filter((k) => k >= 0);
    // Too many late-only colours: give up those nearest the brand.
    while (lateCount(kept) > lateCap) {
      const late = kept.filter(lateOnly).sort((a, b) => toBrand[a]![1] - toBrand[b]![1] || a - b);
      kept = kept.filter((k) => k !== late[0]);
    }
    // Nothing clashed: give up the base colour nearest the brand.
    while (kept.length > slotsNeeded) {
      kept.sort((a, b) => toBrand[a]![0] - toBrand[b]![0] || a - b);
      kept = kept.slice(1);
    }
    const tried = new Set<string>();
    const attempt = (set: number[] | null): number[] | null => {
      if (!set) return null;
      const key = [...set].sort((a, b) => a - b).join();
      if (tried.has(key)) return null;
      tried.add(key);
      return ordered(set);
    };
    const variants = (drop: number): number[][] => {
      const gone: number[][] =
        drop === 1
          ? kept.map((a) => [a])
          : kept.flatMap((a, i) => kept.slice(i + 1).map((b) => [a, b]));
      return gone
        .map((g) =>
          fill(
            kept.filter((k) => !g.includes(k)),
            lateCap,
          ),
        )
        .filter((s): s is number[] => s !== null)
        .sort((a, b) => closestOf(b) - closestOf(a));
    };
    let seq = attempt(fill(kept, lateCap));
    for (let drop = 1; !seq && drop <= 2; drop++) {
      for (const set of variants(drop).slice(0, VARIANTS_TRIED)) {
        seq = attempt(set);
        if (seq) break;
      }
    }
    if (seq)
      return seq.map((k) => ({
        family: candidates[k]!.family,
        light: candidates[k]!.light,
        dark: candidates[k]!.dark,
      }));
  }
  return null;
}

/** Slots 2 to 14 for a brand, and which of the offered Other colours they were chosen with. */
export interface ChartSlotChoice {
  slots: ChartSlot[];
  /** Index into each mode's `others` list. */
  other: { light: number; dark: number };
}

const slotsMemo = new Map<string, ChartSlotChoice>();

/**
 * Slots 2 to 14 for a brand, remembered per brand.
 *
 * `others` offers `--color-chart-other` candidates per mode, in order of
 * preference: the caller's Other walked away from slot 1 until a folded donut
 * can put the two side by side. Which one the slots are chosen with matters,
 * since slots 7 and 14 sit beside Other too, so the pairs are tried least
 * walked first and the first that orders wins. If none does (no brand family
 * or swept custom hue reaches this; see `chartPalette.test.ts`), the first
 * pair is kept with today's slots 2 to 14.
 */
export function chartSlotsFor(
  brand: ModePair,
  others: { light: readonly string[]; dark: readonly string[] },
  exclude: readonly string[] = [],
): ChartSlotChoice {
  const key = [brand.light, brand.dark, others.light, others.dark, ...exclude].join("|");
  const known = slotsMemo.get(key);
  if (known) return known;
  const pairs: [number, number][] = [];
  for (let l = 0; l < others.light.length; l++) {
    for (let d = 0; d < others.dark.length; d++) pairs.push([l, d]);
  }
  pairs.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
  let choice: ChartSlotChoice | undefined;
  for (const [l, d] of pairs.slice(0, OTHER_PAIRS_TRIED)) {
    const slots = searchChartSlots(
      brand,
      { light: others.light[l]!, dark: others.dark[d]! },
      exclude,
    );
    if (slots) {
      choice = { slots, other: { light: l, dark: d } };
      break;
    }
  }
  choice ??= {
    slots: CHART_BASE_PALETTE.slice(1).map(([family, light, dark]) => ({ family, light, dark })),
    other: { light: 0, dark: 0 },
  };
  return remember(slotsMemo, key, () => choice);
}

/** How many Other pairs `chartSlotsFor` tries before it falls back. */
const OTHER_PAIRS_TRIED = 12;

/* ── The branded palette ─────────────────────────────────────────────────── */

/** How far apart two colours sit, as a share of the side-by-side floors: 1 or more is apart. */
export function chartSeparation(a: string, b: string): number {
  return Math.min(chartDeltaE(a, b) / CHART_GATES.normal, chartCvdDeltaE(a, b) / CHART_GATES.cvd);
}

/** What a set of brand shades is held to. */
export interface BrandShadeGates {
  /** Every shade against the chart surface (WCAG ratio). */
  surface: number;
  /** Each shade's OKLCH chroma, so it still reads as the brand, not as black, white or grey. */
  chroma: number;
  /** Whether shades side by side, and Other beside shades 3 and 4, clear the palette's floors. */
  apart: boolean;
}

/**
 * The gates `pickBrandShades` tries, in order. Every brand family meets the
 * first; a muted custom brand, whose ramp runs out of chroma, may need a later
 * one; the last always finds a set, spread as far as the ramp allows.
 */
export const BRAND_SHADE_TIERS: readonly BrandShadeGates[] = [
  { surface: 1.5, chroma: 0.03, apart: true },
  { surface: 1.5, chroma: 0.015, apart: true },
  { surface: 1.5, chroma: 0, apart: true },
  { surface: 1.2, chroma: 0, apart: true },
  { surface: 1, chroma: 0, apart: false },
];

/** Spread beyond this counts the same, so chroma decides between sets that clear it. */
const SHADE_SPREAD_CAP = 16;

/**
 * Pairs of the branded palette a chart puts side by side, 0-based: all but
 * shades 2 and 4, which nothing places together.
 */
export const BRAND_SHADE_PAIRS: readonly [number, number][] = /* @__PURE__ */ chartTouchingPairs(
  CHART_BRAND_SHADES,
  CHART_BRAND_SHADES,
);

/**
 * The branded palette's four steps of `ramp`: `first` (slot 1, the brand
 * colour), then three more, in the order they take slots 2 to 4, and the index
 * of the `BRAND_SHADE_TIERS` entry they meet. Every pair a chart puts side by
 * side clears the palette's floors (ΔE 15, and 8 under colour-blind
 * simulation), shades 2 and 4 the any-pair floor of 12; every shade shows on
 * `surface` and still reads as the brand; shades 3 and 4, which Other sits
 * beside, stay apart from `other`. Of the sets that pass, the most saturated
 * wins once each is spread well enough.
 */
export function pickBrandShades(
  ramp: ColorRamp,
  first: string,
  surface: string,
  other: string,
): { steps: string[]; tier: number } {
  if (!ramp[first]?.hex) throw new Error(`pickBrandShades: the ramp has no step ${first}`);
  return remember(shadeMemo, [rampKey(ramp), first, surface, other].join("|"), () => {
    for (let tier = 0; tier < BRAND_SHADE_TIERS.length; tier++) {
      const steps = shadesAt(ramp, first, surface, other, BRAND_SHADE_TIERS[tier]!);
      if (steps) return { steps, tier };
    }
    // A ramp with fewer than four steps; nothing a theme can produce.
    throw new Error("pickBrandShades: the ramp has fewer than four steps");
  });
}

const shadeMemo = new Map<string, { steps: string[]; tier: number }>();

function shadesAt(
  ramp: ColorRamp,
  first: string,
  surface: string,
  other: string,
  gates: BrandShadeGates,
): string[] | null {
  const hex = (step: string) => ramp[step]!.hex;
  const firstHex = hex(first);
  const usable = CORE_STEPS.filter((step) => {
    const h = ramp[step]?.hex;
    return (
      h &&
      step !== first &&
      contrastRatio(h, surface) >= gates.surface &&
      chartLch(h).C >= gates.chroma &&
      (!gates.apart || apart(h, firstHex))
    );
  });
  const otherSlots = chartOtherNeighbours(CHART_BRAND_SHADES, CHART_BRAND_SHADES).filter(
    (i) => i > 0,
  );
  let best: string[] | null = null;
  let bestScore: [number, number] = [-1, -1];
  for (const a of usable) {
    for (const b of usable) {
      for (const c of usable) {
        if (a === b || a === c || b === c) continue;
        const steps = [first, a, b, c];
        const h = steps.map(hex);
        if (gates.apart) {
          if (!BRAND_SHADE_PAIRS.every(([i, j]) => apart(h[i]!, h[j]!))) continue;
          if (chartDeltaE(h[1]!, h[3]!) < CHART_GATES.closest) continue;
          if (!otherSlots.every((i) => apart(h[i]!, other))) continue;
        }
        const spread = Math.min(
          SHADE_SPREAD_CAP,
          ...BRAND_SHADE_PAIRS.map(([i, j]) => chartSeparation(h[i]!, h[j]!) * CHART_GATES.normal),
        );
        const chroma = Math.min(...h.slice(1).map((x) => chartLch(x).C));
        if (
          spread > bestScore[0] + 1e-9 ||
          (Math.abs(spread - bestScore[0]) <= 1e-9 && chroma > bestScore[1] + 1e-9)
        ) {
          best = steps;
          bestScore = [spread, chroma];
        }
      }
    }
  }
  return best;
}

/** What a brand sequential scale is held to. */
export interface BrandSeqGates {
  /** ΔE, full colour, between neighbouring steps. */
  adjacent: number;
  /** ΔE, worst of protan and deutan, the same. */
  adjacentCvd: number;
  /** ΔE between the palest step and the chart surface. */
  leastFromSurface: number;
  /** The strongest step on the surface (WCAG ratio). */
  strongContrast: number;
  /** The strongest step's chroma: it still carries the hue. */
  strongChroma: number;
  /** The palest step's chroma: a tint, not a grey. */
  paleChroma: number;
}

/**
 * The gates `pickBrandSequential` tries, in order. The first is the fixed
 * scale's, less its strongest-step chroma (0.05, not 0.09: yellow and green
 * ramps lose chroma in their dark steps), and every brand family meets it; a
 * muted custom brand may need a later one; the last always finds a scale.
 */
export const BRAND_SEQ_TIERS: readonly BrandSeqGates[] = [
  {
    adjacent: 8,
    adjacentCvd: 7,
    leastFromSurface: 5,
    strongContrast: 3,
    strongChroma: 0.05,
    paleChroma: 0.02,
  },
  {
    adjacent: 6,
    adjacentCvd: 5,
    leastFromSurface: 5,
    strongContrast: 3,
    strongChroma: 0.05,
    paleChroma: 0.02,
  },
  {
    adjacent: 6,
    adjacentCvd: 5,
    leastFromSurface: 5,
    strongContrast: 3,
    strongChroma: 0.02,
    paleChroma: 0.01,
  },
  {
    adjacent: 0,
    adjacentCvd: 0,
    leastFromSurface: 0,
    strongContrast: 0,
    strongChroma: 0,
    paleChroma: 0,
  },
];

/** Spread beyond this counts the same, so the strongest step's chroma decides. */
const SEQ_SPREAD_CAP = 9;

/**
 * The brand sequential scale: seven steps of `ramp`, palest (nearest the
 * surface) first, each further from the surface than the last, and the index
 * of the `BRAND_SEQ_TIERS` entry it meets. Neighbours stay apart; the palest
 * shows on the surface and is a tint, not a grey; the strongest reaches 3:1
 * and still reads as the hue. Of the scales that pass, the most evenly spread
 * wins, then the most saturated strongest step.
 *
 * A surface picked by hand can sit mid-ramp and leave fewer than seven steps
 * past it. No scale fits there, so it is picked against the mode's white or
 * black instead: a scale that isn't at its best beats a theme that won't build.
 */
export function pickBrandSequential(
  ramp: ColorRamp,
  surface: string,
  mode: ChartMode,
): { steps: string[]; tier: number } {
  return remember(seqMemo, [rampKey(ramp), surface, mode].join("|"), () => {
    for (let tier = 0; tier < BRAND_SEQ_TIERS.length; tier++) {
      const steps = sequentialAt(ramp, surface, mode, BRAND_SEQ_TIERS[tier]!);
      if (steps) return { steps, tier };
    }
    const end = mode === "light" ? "#ffffff" : "#000000";
    if (surface !== end) return pickBrandSequential(ramp, end, mode);
    throw new Error(`pickBrandSequential: fewer than ${CHART_SEQ_STEPS} steps past the surface`);
  });
}

const seqMemo = new Map<string, { steps: string[]; tier: number }>();

function sequentialAt(
  ramp: ColorRamp,
  surface: string,
  mode: ChartMode,
  g: BrandSeqGates,
): string[] | null {
  const away = mode === "light" ? -1 : 1;
  const surfaceL = chartLch(surface).L;
  const steps = CORE_STEPS.flatMap((step) => {
    const hex = ramp[step]?.hex;
    if (!hex) return [];
    const { L, C } = chartLch(hex);
    return (L - surfaceL) * away > 0 ? [{ step, hex, L, C }] : [];
  }).sort((a, b) => (a.L - b.L) * away);
  const n = steps.length;
  const k = CHART_SEQ_STEPS;
  const next = (a: (typeof steps)[number], b: (typeof steps)[number]) =>
    (b.L - a.L) * away > 0 &&
    chartDeltaE(a.hex, b.hex) >= g.adjacent &&
    chartCvdDeltaE(a.hex, b.hex) >= g.adjacentCvd;
  // gap[c][i]: the widest smallest gap of a run of c + 1 steps ending at step i.
  const gap = Array.from({ length: k }, () => new Array<number>(n).fill(-1));
  const from = Array.from({ length: k }, () => new Array<number>(n).fill(-1));
  for (let i = 0; i < n; i++) {
    const s = steps[i]!;
    if (chartDeltaE(s.hex, surface) >= g.leastFromSurface && s.C >= g.paleChroma)
      gap[0]![i] = Infinity;
  }
  for (let c = 1; c < k; c++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        if (gap[c - 1]![j]! < 0 || !next(steps[j]!, steps[i]!)) continue;
        const run = Math.min(gap[c - 1]![j]!, chartDeltaE(steps[j]!.hex, steps[i]!.hex));
        if (run > gap[c]![i]! + 1e-9) {
          gap[c]![i] = run;
          from[c]![i] = j;
        }
      }
    }
  }
  let end = -1;
  let score: [number, number] = [-1, -1];
  for (let i = 0; i < n; i++) {
    const s = steps[i]!;
    const run = gap[k - 1]![i]!;
    if (run < 0 || contrastRatio(s.hex, surface) < g.strongContrast || s.C < g.strongChroma)
      continue;
    const spread = Math.min(run, SEQ_SPREAD_CAP);
    if (
      spread > score[0] + 1e-9 ||
      (Math.abs(spread - score[0]) <= 1e-9 && s.C > score[1] + 1e-9)
    ) {
      end = i;
      score = [spread, s.C];
    }
  }
  if (end < 0) return null;
  const out: string[] = [];
  for (let c = k - 1, i = end; c >= 0; i = from[c]![i]!, c--) out.unshift(steps[i]!.step);
  return out;
}
