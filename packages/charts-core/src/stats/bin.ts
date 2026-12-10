/**
 * Histogram bins: how many values fall in each span of one width.
 *
 * The bin count comes from the data unless it is given. `"auto"` takes the
 * larger of Freedman–Diaconis and Sturges, as numpy's `"auto"` does:
 * Freedman–Diaconis follows the spread of the middle half and suits large
 * samples, Sturges suits small ones, and the larger of the two never leaves a
 * small sample in two or three bars. Either count is a target: d3 rounds the
 * edges to round numbers, so the bars line up with the axis' ticks.
 */
import { bin, thresholdFreedmanDiaconis, thresholdSturges } from "d3-array";
import { round } from "../format.js";

export interface Bin {
  /** The bin's lower edge, inclusive. */
  x0: number;
  /** Its upper edge: exclusive, except the last bin's. */
  x1: number;
  count: number;
}

export type BinMethod =
  | "auto"
  | "fd"
  | "sturges"
  /** About this many bins, at round edges. */
  | { count: number }
  /** Bins of exactly this width, at multiples of it from `anchor` (default 0). */
  | { width: number; anchor?: number };

export interface BinOptions {
  method?: BinMethod;
  /**
   * The span binned; values outside it are left out. Default: the values'
   * extent, rounded out to whole bins.
   */
  domain?: readonly [number, number];
}

/** No histogram reads past this many bars; past it the method is overruled. */
export const MAX_BINS = 100;

export function binValues(values: readonly number[], options: BinOptions = {}): Bin[] {
  const { method = "auto", domain } = options;
  const finite = values.filter(
    (v) => Number.isFinite(v) && (!domain || (v >= domain[0] && v <= domain[1])),
  );
  if (!finite.length) return [];
  const min = domain?.[0] ?? Math.min(...finite);
  const max = domain?.[1] ?? Math.max(...finite);

  if (typeof method === "object" && "width" in method) {
    const widthBins = binsOfWidth(finite, min, max, method.width, method.anchor ?? 0);
    if (widthBins) return widthBins;
  }
  // Every value the same: one bin around it, since a bin of no width draws nothing.
  if (min === max) return [{ x0: min - 0.5, x1: max + 0.5, count: finite.length }];

  const generator = bin().thresholds(
    Math.min(MAX_BINS, Math.max(1, binCount(finite, min, max, method))),
  );
  if (domain) generator.domain([min, max]);
  return generator(finite).map((b) => ({ x0: b.x0!, x1: b.x1!, count: b.length }));
}

function binCount(values: number[], min: number, max: number, method: BinMethod): number {
  if (method === "fd") return thresholdFreedmanDiaconis(values, min, max);
  if (method === "sturges") return thresholdSturges(values);
  if (typeof method === "object" && "count" in method && method.count > 0) {
    return Math.round(method.count);
  }
  return Math.max(thresholdFreedmanDiaconis(values, min, max), thresholdSturges(values));
}

/** Bins at multiples of `width`, or null when the width cannot make a readable histogram. */
function binsOfWidth(
  values: number[],
  min: number,
  max: number,
  width: number,
  anchor: number,
): Bin[] | null {
  if (!(width > 0) || !Number.isFinite(anchor)) return null;
  const start = round(anchor + Math.floor((min - anchor) / width) * width);
  const steps = Math.max(1, Math.ceil(round((max - start) / width)));
  if (steps > MAX_BINS) return null;
  const end = round(start + steps * width);
  const thresholds = Array.from({ length: steps - 1 }, (_, i) => round(start + (i + 1) * width));
  return bin()
    .domain([start, end])
    .thresholds(thresholds)(values)
    .map((b) => ({ x0: b.x0!, x1: b.x1!, count: b.length }));
}
