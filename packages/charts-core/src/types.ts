/**
 * The vocabulary every chart adapter speaks. Nothing here knows about a
 * framework; React, Svelte, Vue and Angular each spell these as their own
 * props, inputs or slots, but the values that reach `mountChart` are these.
 */

/** One row of chart data. The index and each series are fields on it. */
export type ChartDatum = Record<string, unknown>;

/**
 * A categorical colour slot, `--color-chart-1` to `--color-chart-14`, or the
 * grey that series past the fourteenth fold into. A slot, never a CSS colour: the
 * palette is validated as a whole (CHARTS.md), and a raw colour would skip
 * every check that keeps series apart.
 */
export type ChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | "other";

/**
 * How a value is written. Intl options go to `Intl.NumberFormat` with the
 * chart's `locale`; a function gets the number and returns the text.
 */
export type ChartValueFormat = Intl.NumberFormatOptions | ((value: number) => string);

/**
 * How an index value is written: the x axis ticks, the table's row headers,
 * and the readout's title. Intl options go to `Intl.DateTimeFormat` when the
 * index holds dates and to `Intl.NumberFormat` when it holds numbers; a
 * function gets the raw value.
 */
export type ChartIndexFormat =
  | Intl.DateTimeFormatOptions
  | Intl.NumberFormatOptions
  | ((value: unknown) => string);

/**
 * One series: which field of each row it reads, and what it is called.
 *
 * An array of these, not a record keyed by field, because the order is the
 * colour order and the legend order, and JavaScript moves integer-like keys
 * (`"2024"`, `"2025"`) to the front of an object no matter how it was written.
 */
export interface ChartSeries {
  /** The row field this series reads. */
  key: string;
  /** Its name, in the legend, the table header and the readout. */
  label: string;
  /** A fixed slot, when position alone would not do (see `resolveSeries`). */
  color?: ChartColor;
  /** How this series' values are written, over the chart's `valueFormat`. */
  format?: ChartValueFormat;
}

/**
 * A value to read the data against: a target, a threshold, a launch, a
 * season. It is drawn on the plot with its label, and listed under the table,
 * so the table still holds everything the plot shows.
 *
 * A line marks one value, a band the span between two. On the value axis (the
 * default) they are numbers in the data's own units. With `axis: "index"` they
 * are index values, as the rows hold them: a category, a date or a number.
 */
export type ChartReference = ChartReferenceLine | ChartReferenceBand;

/** Where a reference sits: a number on the value axis, or an index value. */
export type ChartReferenceValue = number | string | Date;

export interface ChartReferenceLine {
  /** What it marks, on the plot and in the table ("Target"). */
  label: string;
  /** Which axis `value` is on. Default `"value"`. */
  axis?: "value" | "index";
  value: ChartReferenceValue;
}

export interface ChartReferenceBand {
  /** What it marks, on the plot and in the table ("Normal range"). */
  label: string;
  /** Which axis `from` and `to` are on. Default `"value"`. */
  axis?: "value" | "index";
  from: ChartReferenceValue;
  to: ChartReferenceValue;
}

/**
 * A range around one series' line, read from two fields of each row: a
 * forecast's interval, a measurement's error. It is drawn as a tint of the
 * series' colour under its line, hidden with it, and given its own column in
 * the table and its own row in the readout. A row missing either bound has no
 * band, so a band can cover the forecast and leave the history bare.
 */
export interface ChartSeriesBand {
  /** The key of the series it surrounds. */
  series: string;
  /** The fields holding each row's lower and upper bound. */
  lower: string;
  upper: string;
  /** What it is, in the readout and the table ("80% interval"). Default: "<series label> range". */
  label?: string;
}

/** What a chart's index holds, decided from the data (`inferIndexType`). */
export type ChartIndexType = "category" | "number" | "date";

/** A value on a chart's index, as the rows hold it: a category, a number or a `Date`. */
export type ChartIndexValue = string | number | Date;

/**
 * The stretch of the index a zoomed chart shows, both ends included, written
 * as the rows hold their index values: `{ from: "Mar", to: "Aug" }`, or two
 * dates. `null` stands for every row.
 */
export interface ChartZoomRange<V extends ChartIndexValue = ChartIndexValue> {
  from: V;
  to: V;
}

export type ChartKind =
  | "line"
  | "area"
  | "bar"
  | "candlestick"
  | "composed"
  | "distribution"
  | "donut"
  | "dot"
  | "funnel"
  | "gauge"
  | "histogram"
  | "gantt"
  | "heatmap"
  | "map"
  | "network"
  | "marimekko"
  | "radar"
  | "radial"
  | "sankey"
  | "scatter"
  | "sparkline"
  | "tree"
  | "waffle"
  | "sunburst"
  | "treemap"
  | "waterfall";
/**
 * The kinds drawn inside a frame (caption, legend, table view): every kind but
 * the sparkline, which is an image on its own. A new kind joins `ChartKind`
 * and every adapter's frame takes it.
 */
export type ChartFrameKind = Exclude<ChartKind, "sparkline">;

/**
 * How large a chart's text is drawn. `"md"`, the default, sets the plot's own
 * text (axis ticks, data, reference, node and cell labels, a scale's numbers)
 * at 12px and the legend at 14px; `"sm"` at 10px and 12px, for dense
 * dashboards; `"lg"` at 14px and 16px, for charts that are read from further
 * away. Each step is a type token, so a theme's type scale carries through.
 */
export type ChartTextSize = "sm" | "md" | "lg";
/**
 * Which colours a chart's series take. `"categorical"`, the default, is the
 * fourteen-colour palette, led by the brand. `"brand"` is four shades of the
 * brand, for a chart that should read as the brand: a fifth series and on take
 * the categorical palette from slot 2, a donut folds past its fourth slice, and
 * the sequential scale is in the brand's hue. The diverging scale is the same
 * in both.
 */
export type ChartPalette = "categorical" | "brand";
/**
 * A legend key's shape, mirroring the mark: a line, a square, a dot for point
 * marks, or an outlined square for a hollow mark (a candlestick's up candles).
 */
export type ChartLegendShape = "line" | "rect" | "point" | "hollow";
export type ChartView = "chart" | "table";
export type ChartCurve = "linear" | "monotone" | "step";
/**
 * How a bar chart's series share a row.
 *
 * - `grouped`: side by side, each from zero.
 * - `stacked`: added into one bar; negative values stack down from zero.
 * - `expanded`: stacked, and each bar scaled to 100%, so it reads as shares.
 * - `diverging`: stacked either side of zero, for answers on a scale ("Strongly
 *   disagree" to "Strongly agree"). The first half of the series go below zero
 *   and the second half above, a middle one split across it, and each is
 *   coloured from the diverging scale by its place.
 */
export type ChartBarLayout = "grouped" | "stacked" | "expanded" | "diverging";
/**
 * How an area chart's series share the plot.
 *
 * - `overlap`: each a light wash under its line, from zero; they overlap.
 * - `stacked`: each a solid band on the one before, for parts of a total.
 * - `expanded`: stacked, and each row scaled to 100%, for shares.
 * - `stream`: stacked around a centre line that moves to keep the bands
 *   flat, for how a mix changes; it has no value axis.
 */
export type ChartAreaLayout = "overlap" | "stacked" | "expanded" | "stream";
export type ChartOrientation = "vertical" | "horizontal";
/**
 * How a dot chart marks each value.
 *
 * - `dot`: a dot alone, every series' on its row's line, for comparing values
 *   where the axis need not start at zero.
 * - `lollipop`: a dot on a stem from zero, a lighter bar chart for many rows.
 *   Two or more series sit side by side in the row.
 * - `dumbbell`: each series' dot, joined by a bar from the least to the most,
 *   for the gap between two values: before and after, plan and actual.
 */
export type ChartDotVariant = "dot" | "lollipop" | "dumbbell";
/**
 * How a distribution chart draws each group's values.
 *
 * - `box`: a box from the first quartile to the third with the median across
 *   it, whiskers to the furthest values within 1.5 × the box's height, and a
 *   dot for each value past them.
 * - `violin`: the values' smoothed density, mirrored, with the quartiles and
 *   the median marked inside, for the shape a box hides, such as two humps.
 * - `ridgeline`: each group's density as a ridge in a row of its own, the rows
 *   overlapping a little, for many groups compared by shape.
 * - `beeswarm`: a dot per value, moved aside only as far as it must be to stop
 *   overlapping, for a few hundred values or fewer, each seen.
 */
export type ChartDistributionVariant = "box" | "violin" | "ridgeline" | "beeswarm";
/**
 * How a histogram chart draws one measure's distribution.
 *
 * - `histogram`: a bar per bin, its height the values in it. Bins touch, as
 *   the spans they count do; groups stack, so each bar's height is the bin's
 *   total.
 * - `density`: a smoothed curve (Gaussian kernel density), its area 1, for
 *   the shape without the bins' steps. Groups overlap, each its own curve.
 * - `ecdf`: a step line rising to 100% at each value, the share of values at
 *   or below it, for reading medians and percentiles. Groups overlap.
 */
export type ChartHistogramVariant = "histogram" | "density" | "ecdf";
/**
 * A histogram's bins: about this many, at round edges, or `{ width }`, bins of
 * exactly that width at its multiples.
 */
export type ChartHistogramBins = number | { width: number };
/**
 * How a scatter draws its rows:
 * - `points`: a point per row, the default.
 * - `hexbin`: hexagons tiling the plot, each coloured by how many points fall
 *   in it, for more points than can be seen one by one. Needs a number `x`.
 */
export type ChartScatterVariant = "points" | "hexbin";
/** What a waterfall's step is: a change up or down, or a total from 0. */
export type ChartWaterfallKind = "increase" | "decrease" | "total";
/** What a candlestick's candle is: closed at or above its open, or below it. */
export type ChartCandlestickKind = "up" | "down";
/**
 * How a sparkline draws its values.
 *
 * - `line`: a 2px line, for a trend.
 * - `area`: the line over a wash, for a volume.
 * - `bar`: a column per value from zero, for counts in separate periods, such
 *   as a day's orders, where a line would suggest values between them.
 */
export type ChartSparklineVariant = "line" | "area" | "bar";
/**
 * A donut chart's slices.
 *
 * - `donut`: a ring, its hole free for the total (`centerValue`).
 * - `pie`: full wedges with no hole, so no centre text.
 */
export type ChartDonutShape = "donut" | "pie";
/**
 * How far a donut chart's slices go round.
 *
 * - `full`: a whole circle.
 * - `half`: the top half, flat side down, in half the height.
 */
export type ChartDonutAngle = "full" | "half";
/**
 * How a radial chart draws its values round the dial.
 *
 * - `bar`: a bar per series side by side in each row's wedge, growing out
 *   from a small hole, for counts in separate periods, such as each hour's.
 * - `line`: a line per series, closed round the dial, for a cycle's shape.
 * - `area`: the line over a wash.
 */
export type ChartRadialVariant = "bar" | "line" | "area";
/**
 * How far a gauge's rings go round.
 *
 * - `arc`: three quarters of a turn, open at the foot, as a dial reads one
 *   value against its maximum.
 * - `ring`: a whole turn, for concentric rings each filling toward its own
 *   goal.
 */
export type ChartGaugeShape = "arc" | "ring";

/**
 * What a map chart draws.
 *
 * - `choropleth`: each area of the shapes filled by its value, from the
 *   sequential scale, or the diverging one when values run both sides of 0.
 * - `bubble`: a circle at each place, its area in proportion to its value.
 * - `routes`: a great-circle arc between two places, wider for a larger value.
 * - `vectors`: an arrow at each place pointing its direction, longer for a
 *   larger magnitude: wind, currents, migration.
 */
export type ChartMapVariant = "choropleth" | "bubble" | "routes" | "vectors";
/**
 * How a map lays the sphere flat.
 *
 * - `equalEarth`: the whole world, each area at its true size.
 * - `mercator`: the world as web maps show it, fitted to the shapes between
 *   56°S and 84°N, and cut at the plot's edge beyond them.
 * - `albersUsa`: the United States, Alaska and Hawaii inset.
 * - `globe`: an orthographic globe the reader turns by dragging, by the
 *   keyboard, or by stepping to a value on its far side.
 */
export type ChartMapProjection = "equalEarth" | "mercator" | "albersUsa" | "globe";

/**
 * A sparkline's colour: a palette slot, or `"brand"` for the theme's brand
 * (`--color-chart-brand`, the brand step a primary button uses). Only a
 * sparkline takes the brand: it is one series on its own, so it can never sit
 * beside a palette colour the brand might resemble.
 */
export type SparklineColor = ChartColor | "brand";

/**
 * A set of shapes as TopoJSON, as world-atlas and us-atlas ship them. Only
 * what charts-core reads is typed, so a file imported as JSON fits without a
 * cast, and no TopoJSON types package reaches a consumer's types.
 */
export interface ChartTopology {
  type: string;
  /** The topology's shape collections, by name: `countries`, `states`. */
  objects: Record<string, { type: string }>;
  arcs: readonly unknown[];
  transform?: { scale: readonly number[]; translate: readonly number[] };
  bbox?: readonly number[];
}
