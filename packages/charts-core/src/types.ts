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

/** What a chart's index holds, decided from the data (`inferIndexType`). */
export type ChartIndexType = "category" | "number" | "date";

export type ChartKind = "line" | "area" | "bar" | "donut" | "sparkline";
/**
 * The kinds drawn inside a frame (caption, legend, table view): every kind but
 * the sparkline, which is an image on its own. A new kind joins `ChartKind`
 * and every adapter's frame takes it.
 */
export type ChartFrameKind = Exclude<ChartKind, "sparkline">;
/** A legend key's shape, mirroring the mark: a line, a square, or a dot for point marks. */
export type ChartLegendShape = "line" | "rect" | "point";
export type ChartView = "chart" | "table";
export type ChartCurve = "linear" | "monotone" | "step";
export type ChartBarLayout = "grouped" | "stacked";
export type ChartOrientation = "vertical" | "horizontal";
export type ChartSparklineVariant = "line" | "area";

/**
 * A sparkline's colour: a palette slot, or `"brand"` for the theme's brand
 * (`--color-chart-brand`, the brand step a primary button uses). Only a
 * sparkline takes the brand: it is one series on its own, so it can never sit
 * beside a palette colour the brand might resemble.
 */
export type SparklineColor = ChartColor | "brand";
