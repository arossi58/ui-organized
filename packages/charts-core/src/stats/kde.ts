/**
 * A smoothed distribution: Gaussian kernel density, for violins, ridgelines
 * and density curves.
 *
 * It is read on a fixed grid, the same number of points across the same span
 * for every group a chart compares, so ridges and violins line up and a
 * redraw never shifts a curve. The bandwidth is Silverman's rule of thumb
 * unless it is given: it suits one-humped data, and smooths a second hump
 * away more than it invents one.
 */
import { quantileSorted } from "d3-array";

export interface DensityPoint {
  x: number;
  /** Density at `x`, per unit of x: the curve's area is 1. */
  density: number;
}

export interface DensityOptions {
  /** The kernel's standard deviation, in x's units. Default: `silvermanBandwidth`. */
  bandwidth?: number;
  /**
   * The span read. Default: the values' extent and `cut` bandwidths either
   * side, so the curve comes down to nearly nothing at both ends. Groups on
   * one axis should share a domain.
   */
  domain?: readonly [number, number];
  /** Points read across the domain, ends included. Default 100. */
  points?: number;
  /** Bandwidths beyond the data the default domain reaches. Default 3. */
  cut?: number;
}

/**
 * Silverman's rule: 0.9 × min(σ, IQR / 1.34) × n^(-1/5). A sample with no
 * spread (one value, or every value the same) gets 1, so it still draws.
 */
export function silvermanBandwidth(values: readonly number[]): number {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const n = sorted.length;
  if (n < 2) return 1;
  const mean = sorted.reduce((sum, v) => sum + v, 0) / n;
  const sd = Math.sqrt(sorted.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (n - 1));
  const iqr = (quantileSorted(sorted, 0.75)! - quantileSorted(sorted, 0.25)!) / 1.34;
  const spread = sd > 0 && iqr > 0 ? Math.min(sd, iqr) : sd || iqr;
  return spread > 0 ? 0.9 * spread * n ** -0.2 : 1;
}

/** Past this many bandwidths a value adds less than e^-32 to the density: left out. */
const REACH = 8;

export function kernelDensity(
  values: readonly number[],
  options: DensityOptions = {},
): DensityPoint[] {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return [];
  const h =
    options.bandwidth && options.bandwidth > 0 ? options.bandwidth : silvermanBandwidth(sorted);
  const cut = options.cut ?? 3;
  const [start, stop] = options.domain ?? [
    sorted[0]! - cut * h,
    sorted[sorted.length - 1]! + cut * h,
  ];
  const count = Math.max(2, Math.round(options.points ?? 100));
  const scale = 1 / (sorted.length * h * Math.sqrt(2 * Math.PI));
  const points: DensityPoint[] = [];
  for (let i = 0; i < count; i++) {
    const x = start + ((stop - start) * i) / (count - 1);
    let sum = 0;
    for (let j = lowerBound(sorted, x - REACH * h); j < sorted.length; j++) {
      const u = (x - sorted[j]!) / h;
      if (u < -REACH) break;
      sum += Math.exp(-0.5 * u * u);
    }
    points.push({ x, density: sum * scale });
  }
  return points;
}

/** The first index whose value is at least `x`. */
function lowerBound(sorted: readonly number[], x: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sorted[mid]! < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
