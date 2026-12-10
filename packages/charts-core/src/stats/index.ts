/**
 * What the statistical and stacked charts compute before anything is drawn.
 *
 * Pure: numbers in, numbers out, nothing about the DOM or Unovis, so each is
 * tested on its own and the table reads the same numbers the plot draws.
 * Models call them through `cached`, keyed by the data array, so a prop change
 * that leaves the data alone recomputes nothing.
 *
 * | Module | For |
 * |---|---|
 * | `bin` | HistogramChart |
 * | `kde` | DistributionChart's violin and ridgeline, the density histogram |
 * | `quantile` | DistributionChart's box plot |
 * | `ecdf` | HistogramChart's ECDF |
 * | `stack` | stacked, 100% and stream areas; diverging and 100% bars |
 * | `waterfall` | WaterfallChart |
 * | `dodge` | DistributionChart's beeswarm |
 * | `hexbin` | ScatterChart's hexbin variant |
 * | `aligned` | ComposedChart's second value axis |
 *
 * Not exported from the package: each chart's model reads these, and a module
 * joins the public API when a reason to call it directly does.
 */
export { cached, column, sortedColumn } from "./memo.js";
export { binValues, MAX_BINS, type Bin, type BinMethod, type BinOptions } from "./bin.js";
export { boxSummary, type BoxSummary } from "./quantile.js";
export {
  kernelDensity,
  silvermanBandwidth,
  type DensityOptions,
  type DensityPoint,
} from "./kde.js";
export { ecdf, type EcdfStep } from "./ecdf.js";
export {
  stackSeries,
  type StackLayer,
  type StackLayout,
  type StackOffset,
  type StackOrder,
} from "./stack.js";
export {
  waterfallSteps,
  type WaterfallEntry,
  type WaterfallLayout,
  type WaterfallStep,
} from "./waterfall.js";
export { dodge, type DodgeOptions } from "./dodge.js";
export { hexagonPath, hexbin, type HexBin } from "./hexbin.js";
export { alignedAxis, type AlignedAxis } from "./aligned.js";
