/**
 * Series stacked one on another: where each series' band starts and ends at
 * each row. Stacked areas and bars, the 100% layout, the stream graph and
 * diverging bars are all this with a different offset.
 *
 * - `none`: from 0, each series on the one before.
 * - `expand`: each row's total scaled to 1, for shares.
 * - `silhouette`: centred on 0, for a stream graph.
 * - `wiggle`: a stream graph whose baseline moves to keep the bands as flat
 *   as it can (Byron and Wattenberg); best with `order: "insideOut"`.
 * - `diverging`: positive values stacked up from 0 and negative ones down.
 *
 * The layers come back in the order the keys were given, whatever order they
 * are stacked in, because colour follows the series (`resolveSeries`).
 * `order` is the stacking order, bottom first.
 */
import {
  stack,
  stackOffsetDiverging,
  stackOffsetExpand,
  stackOffsetNone,
  stackOffsetSilhouette,
  stackOffsetWiggle,
  stackOrderInsideOut,
  stackOrderNone,
} from "d3-shape";
import { toNumber } from "../series.js";
import type { ChartDatum } from "../types.js";

export type StackOffset = "none" | "expand" | "silhouette" | "wiggle" | "diverging";
/**
 * `given` stacks in the keys' order. `insideOut` puts the series that peak
 * earliest in the middle and the later ones outside, which keeps a stream
 * graph's bands flattest (use it with `wiggle`).
 */
export type StackOrder = "given" | "insideOut";

export interface StackLayer {
  key: string;
  /** Per row, the band's `[start, end]` on the value axis. */
  bands: Array<readonly [number, number]>;
}

export interface StackLayout {
  /** One per key, in the keys' order. */
  layers: StackLayer[];
  /** The keys from the bottom of the stack to the top. */
  order: string[];
  /** The lowest start and highest end of any band; null with no rows. */
  extent: readonly [number, number] | null;
}

const OFFSETS = {
  none: stackOffsetNone,
  expand: stackOffsetExpand,
  silhouette: stackOffsetSilhouette,
  wiggle: stackOffsetWiggle,
  diverging: stackOffsetDiverging,
} as const;

/** A missing value stacks as 0: a band of no height, with the bands above it where they were. */
export function stackSeries(
  data: readonly ChartDatum[],
  keys: readonly string[],
  { offset = "none", order = "given" }: { offset?: StackOffset; order?: StackOrder } = {},
): StackLayout {
  const series = stack<ChartDatum, string>()
    .keys(keys)
    .value((row, key) => toNumber(row[key]) ?? 0)
    .offset(OFFSETS[offset])
    .order(order === "insideOut" ? stackOrderInsideOut : stackOrderNone)(data);
  let min = Infinity;
  let max = -Infinity;
  const layers = series.map((s) => ({
    key: s.key,
    bands: s.map(([start, end]) => {
      min = Math.min(min, start, end);
      max = Math.max(max, start, end);
      return [start, end] as const;
    }),
  }));
  return {
    layers,
    order: [...series].sort((a, b) => a.index - b.index).map((s) => s.key),
    extent: data.length && keys.length ? [min, max] : null,
  };
}
