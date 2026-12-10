import type {
  ChartAreaLayout,
  ChartBarLayout,
  ChartColor,
  ChartCurve,
  ChartDatum,
  ChartIndexFormat,
  ChartOrientation,
  ChartReference,
  ChartSeries,
  ChartSparklineVariant,
  ChartValueFormat,
  ChartView,
  SparklineColor,
} from "@ui-organized/charts-core";

/**
 * What every framed chart takes. The same names as React's; `hiddenSeries` and
 * `view` are `v-model`s here (`v-model:hidden-series`, `v-model:view`), and
 * `description` and `empty` can also be slots.
 */
export interface ChartFrameProps {
  /** What the chart shows ("Revenue by month"). Required: it names the figure and its table. */
  label: string;
  description?: string;
  /** Show the caption. Off, it is still read, just not seen. Default true. */
  captionVisible?: boolean;
  /** Plot height in px. Default 240. */
  height?: number;
  legend?: boolean | "auto";
  legendLabel?: string;
  view?: ChartView;
  defaultView?: ChartView;
  tableToggle?: boolean;
  tableToggleLabel?: string;
  loading?: boolean;
  valueFormat?: ChartValueFormat;
  locale?: string;
  tooltip?: boolean;
  /**
   * Make the plot a tab stop whose readouts the keyboard steps through: arrows,
   * Home and End move, Enter pins, Escape clears, and each step is announced.
   * Off, or with `tooltip` off, the plot takes no focus. Default true.
   */
  keyboard?: boolean;
  /** What a screen reader says the keys do when the plot takes focus. Default: an English sentence. */
  keyboardHint?: string;
}

export interface XYChartProps extends ChartFrameProps {
  data: readonly ChartDatum[];
  index: string;
  indexLabel?: string;
  series: readonly ChartSeries[];
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  indexFormat?: ChartIndexFormat;
  yDomain?: [number | undefined, number | undefined];
  grid?: boolean;
  /**
   * Lines and bands to read the data against: a target, a threshold, a launch.
   * Each is drawn with its label and listed under the table. On the value axis
   * by default; `axis: "index"` places one at an index value instead.
   */
  references?: readonly ChartReference[];
}

export interface LineChartProps extends XYChartProps {
  curve?: ChartCurve;
}
export interface AreaChartProps extends XYChartProps {
  curve?: ChartCurve;
  /**
   * How series share the plot: `overlap` (the default) a light wash under each
   * line, from zero; `stacked` solid bands, one on another, for parts of a
   * total; `expanded` stacked to 100%, for shares; `stream` stacked around a
   * moving centre line, for how a mix changes, with no value axis.
   */
  layout?: ChartAreaLayout;
}
export interface BarChartProps extends XYChartProps {
  /**
   * How series share a row: `grouped` (the default) side by side; `stacked`
   * added into one bar; `expanded` stacked to 100%, for shares; `diverging`
   * either side of zero, for answers on a scale, the first half of the series
   * below and the rest above, coloured from the diverging scale.
   */
  layout?: ChartBarLayout;
  orientation?: ChartOrientation;
  /**
   * Name each bar's value at its end; stacked, each stack's total. Labels that
   * would overlap are left out; the readout and table have every value. Not on
   * the `expanded` or `diverging` layouts.
   */
  valueLabels?: boolean;
}

export interface DonutChartProps extends ChartFrameProps {
  data: readonly ChartDatum[];
  index: string;
  value: string;
  indexLabel?: string;
  valueLabel?: string;
  centerLabel?: string;
  centerValue?: string;
  otherLabel?: string;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
}

export interface SparklineProps {
  label: string;
  data: readonly ChartDatum[];
  value: string;
  index?: string;
  variant?: ChartSparklineVariant;
  /** A palette slot, or `"brand"` for the theme's brand colour. Default 1. */
  color?: SparklineColor;
  height?: number;
  trendLabel?: string;
  valueFormat?: ChartValueFormat;
  locale?: string;
}

export type {
  ChartColor,
  ChartDatum,
  ChartIndexFormat,
  ChartReference,
  ChartSeries,
  ChartValueFormat,
  ChartView,
  SparklineColor,
};
