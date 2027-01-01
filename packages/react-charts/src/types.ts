import type * as React from "react";
import type {
  ChartCandlestickKind,
  ChartColor,
  ChartComposedMark,
  ChartComposedSeries,
  ChartDatum,
  ChartDistributionVariant,
  ChartDonutAngle,
  ChartDonutShape,
  ChartDotVariant,
  ChartGaugeShape,
  ChartHistogramBins,
  ChartHistogramVariant,
  ChartIndexFormat,
  ChartMapProjection,
  ChartMapVariant,
  ChartRadialVariant,
  ChartReference,
  ChartScatterVariant,
  ChartScaleKind,
  ChartSeries,
  ChartSeriesBand,
  ChartTextSize,
  ChartPalette,
  ChartTopology,
  ChartValueFormat,
  ChartView,
  ChartWaterfallKind,
  ChartZoomRange,
  GanttDateFormat,
  SparklineColor,
} from "@ui-organized/charts-core";

/**
 * What every framed chart takes: its name, its frame, and how values read.
 * The same names in Svelte, Vue and Angular.
 */
export interface ChartFrameProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "title" | "children" | "defaultValue"
> {
  /**
   * What the chart shows, as a short name ("Revenue by month"). Required: it is
   * the figure's caption and the table's, and the plot itself is never read.
   */
  label: string;
  /** A sentence under the label: the period, the unit, the takeaway. */
  description?: React.ReactNode;
  /** Show the caption. Off, it is still read, just not seen. Default true. */
  captionVisible?: boolean;
  /** Plot height in px. Default 240. */
  height?: number;
  /**
   * How large the chart's text is: `"sm"` for a dense dashboard (10px plot
   * labels, 12px legend), `"md"` (12px and 14px) or `"lg"` for a chart read
   * from further away (14px and 16px). The axis ticks, the data, reference,
   * node and cell labels, the legend and the Table toggle follow it; the
   * caption, readout and table keep their sizes. Default "md".
   */
  textSize?: ChartTextSize;
  /**
   * Which colours the series take. `"categorical"`, the default, is the
   * fourteen-colour palette, led by the brand. `"brand"` is four shades of the
   * brand, for a chart that should read as the brand: a fifth series and on
   * take the categorical palette from slot 2, a donut folds past its fourth
   * slice, and a chart coloured by value uses the brand's hue. Keep to
   * `"categorical"` when the reader compares more than four series.
   */
  palette?: ChartPalette;
  /** `"auto"` (the default) shows a legend for two or more series and none for one. */
  legend?: boolean | "auto";
  /** The legend's accessible name. Default "Series". */
  legendLabel?: string;
  /** `"chart"` draws the plot; `"table"` shows the same data as a table in its place. */
  view?: ChartView;
  defaultView?: ChartView;
  onViewChange?: (view: ChartView) => void;
  /** Offer the table toggle. The table is in the page either way, for screen readers. Default true. */
  tableToggle?: boolean;
  /** The toggle's text. Default "Table". */
  tableToggleLabel?: string;
  /**
   * Offer a Download group after the table toggle: an SVG and a PNG button
   * that save the chart as a reader sees it, its label as a title, its legend
   * and its plot (the plot even in table view). Its code loads on the first
   * click. Default false.
   */
  exportable?: boolean;
  /** The saved file's name, without its extension. Default: the label, slugified (`revenue-by-month`). */
  exportFilename?: string;
  /** The Download group's accessible name. Default "Download". */
  exportLabel?: string;
  /** The SVG button's text. Default "SVG". */
  exportSvgLabel?: string;
  /** The PNG button's text. Default "PNG". */
  exportPngLabel?: string;
  /** Shows a skeleton in the plot's place and marks the figure busy. */
  loading?: boolean;
  /** Shown in the plot's place when `data` is empty. Default: a small "No data" empty state. */
  empty?: React.ReactNode;
  /** How values are written: Intl number options, or a function. */
  valueFormat?: ChartValueFormat;
  /** Locale for every number and date. Default: the nearest LocaleProvider's, else en-US. */
  locale?: string;
  /** Hover readouts. They only ever repeat what the table holds. Default true. */
  tooltip?: boolean;
  /**
   * Make the plot a tab stop whose readouts the keyboard steps through: the
   * arrow keys move from one to the next, Home and End jump to the ends, Enter
   * pins one and Escape clears it, and each step is announced. Off, or with
   * `tooltip` off, the plot takes no focus; the table holds every value either
   * way. Default true.
   */
  keyboard?: boolean;
  /** What a screen reader says the keys do when the plot takes focus. Default: an English sentence. */
  keyboardHint?: string;
}

/**
 * Brush and zoom, on line, area, vertical bar, composed and candlestick
 * charts. The same names in Svelte, Vue and Angular.
 */
export interface ChartZoomProps {
  /**
   * Let the reader zoom into a stretch of the index: a brush strip under the
   * plot, Ctrl or Cmd with the wheel over it, and `+`, `-` and `0` on the
   * focused plot. The axes, readouts and keyboard steps follow the range; the
   * table keeps every row. Not on horizontal bars. Default false.
   */
  zoom?: boolean;
  /**
   * The range shown, both ends included, in index values as the rows hold
   * them (`{ from: "Mar", to: "Aug" }`, or two dates), or null for every row.
   * With a line chart's `window`, null shows the window.
   */
  zoomRange?: ChartZoomRange | null;
  /** The range to start from when `zoomRange` is not controlled. Default null. */
  defaultZoomRange?: ChartZoomRange | null;
  /** Called with the range the brush, the wheel, the keys or Reset zoom asked for. */
  onZoomRangeChange?: (range: ChartZoomRange | null) => void;
  /** The button shown while zoomed, which shows every row again. Default "Reset zoom". */
  zoomResetLabel?: string;
}

/** Charts plotted against an index: line, area and bar. */
export interface XYChartProps extends ChartFrameProps {
  data: readonly ChartDatum[];
  /** The field each row is placed by: a category, a number or a `Date`. */
  index: string;
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** The series to plot, in colour and legend order. */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How index values are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /** Fix either end of the value axis; leave an end `undefined` for the data to set it, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. Default true. */
  grid?: boolean;
  /**
   * Lines and bands to read the data against: a target, a threshold, a launch.
   * Each is drawn with its label and listed under the table. On the value axis
   * by default; `axis: "index"` places one at an index value instead.
   */
  references?: readonly ChartReference[];
  /**
   * Link this chart's cursor to every chart on the page with the same id:
   * hovering or stepping one reads out the same index value on the others, by
   * value, so small multiples can be read across. A chart without that value
   * shows nothing. Pinning and the spoken readout stay with the chart driven.
   */
  syncId?: string;
}

export type {
  ChartCandlestickKind,
  ChartColor,
  ChartComposedMark,
  ChartComposedSeries,
  ChartDatum,
  ChartDistributionVariant,
  ChartDonutAngle,
  ChartDonutShape,
  ChartDotVariant,
  ChartGaugeShape,
  ChartHistogramBins,
  ChartHistogramVariant,
  ChartIndexFormat,
  ChartMapProjection,
  ChartMapVariant,
  ChartRadialVariant,
  ChartReference,
  ChartScatterVariant,
  ChartScaleKind,
  ChartSeries,
  ChartSeriesBand,
  ChartTopology,
  ChartValueFormat,
  ChartView,
  ChartWaterfallKind,
  ChartZoomRange,
  GanttDateFormat,
  SparklineColor,
};
