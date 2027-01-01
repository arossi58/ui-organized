import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type {
  ChartAreaLayout,
  ChartBarLayout,
  ChartCandlestickKind,
  ChartColor,
  ChartComposedMark,
  ChartComposedSeries,
  ChartCurve,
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
  ChartOrientation,
  ChartReference,
  ChartScatterVariant,
  ChartScaleKind,
  ChartSeries,
  ChartSeriesBand,
  ChartSparklineVariant,
  ChartTextSize,
  ChartPalette,
  ChartTopology,
  ChartValueFormat,
  ChartView,
  ChartWaterfallKind,
  ChartZoomRange,
  DistributionLabels,
  GanttDateFormat,
  SparklineColor,
  TreeOrientation,
} from "@ui-organized/charts-core";

/**
 * What every framed chart takes. The same names as React's
 * (`@ui-organized/react-charts`); the parity gate holds the markup to it.
 * `hiddenSeries` and `view` are bindable.
 */
export interface ChartFrameProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
  /** What the chart shows ("Revenue by month"). Required: it names the figure and its table. */
  label: string;
  /** A sentence under the label: the period, the unit, the takeaway. */
  description?: string | Snippet;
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
  /** `"chart"` draws the plot; `"table"` shows the same data as a table. Bindable. */
  view?: ChartView;
  defaultView?: ChartView;
  onViewChange?: (view: ChartView) => void;
  /** Offer the table toggle. Default true. */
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
  /** Dims a drawn chart while it reloads; a first load shows a skeleton. */
  loading?: boolean;
  /** Shown in the plot's place when `data` is empty. Default: a small "No data" empty state. */
  empty?: Snippet;
  valueFormat?: ChartValueFormat;
  /** Locale for every number and date. Default: the nearest LocaleProvider's, else en-US. */
  locale?: string;
  /** Hover readouts. Default true. */
  tooltip?: boolean;
  /**
   * Make the plot a tab stop whose readouts the keyboard steps through: arrows,
   * Home and End move, Enter pins, Escape clears, and each step is announced.
   * Off, or with `tooltip` off, the plot takes no focus. Default true.
   */
  keyboard?: boolean;
  /** What a screen reader says the keys do when the plot takes focus. Default: an English sentence. */
  keyboardHint?: string;
  class?: string;
}

/**
 * Brush and zoom, on line, area, vertical bar, composed and candlestick
 * charts. React's ChartZoomProps, with the range bindable.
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
   * With a line chart's `window`, null shows the window. Bindable.
   */
  zoomRange?: ChartZoomRange | null;
  /** The range to start from when `zoomRange` is not bound. Default null. */
  defaultZoomRange?: ChartZoomRange | null;
  /** Called with the range the brush, the wheel, the keys or Reset zoom asked for. */
  onZoomRangeChange?: (range: ChartZoomRange | null) => void;
  /** The button shown while zoomed, which shows every row again. Default "Reset zoom". */
  zoomResetLabel?: string;
}

/** Line, area and bar. */
export interface XYChartProps extends ChartFrameProps {
  data: readonly ChartDatum[];
  index: string;
  indexLabel?: string;
  series: readonly ChartSeries[];
  /** Keys of series not drawn. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  indexFormat?: ChartIndexFormat;
  yDomain?: [number | undefined, number | undefined];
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

export interface LineChartProps extends XYChartProps, ChartZoomProps {
  curve?: ChartCurve;
  /** Mark every value with a dot, for few rows whose values matter one by one: a slope or a rank. */
  points?: boolean;
  /**
   * Name each series, with its last value, beside its line's last point. Labels
   * that would overlap move apart. Use it instead of colour-matching when the
   * lines cross or end close together; the legend stays.
   */
  endLabels?: boolean;
  /**
   * Run the value axis downwards, so the least value is at the top: a rank,
   * first place highest. Pair it with `yDomain` set to the ranks' ends.
   */
  yReverse?: boolean;
  /**
   * Draw only the last `window` rows, so a live chart keeps a fixed span as rows
   * arrive; the table holds the same rows. A chart that updates on its own needs
   * a control to pause it. With `zoom`, the window is where the chart starts:
   * the brush reaches every row, and so does the table.
   */
  window?: number;
  /**
   * A range around a series' line, such as a forecast's interval, read from two
   * fields of each row and drawn as a tint of the series' colour. Each is a
   * column in the table and a row in the readout. A row missing a bound has none.
   */
  bands?: readonly ChartSeriesBand[];
}

export interface AreaChartProps extends XYChartProps, ChartZoomProps {
  curve?: ChartCurve;
  /**
   * How series share the plot: `overlap` (the default) a light wash under each
   * line, from zero; `stacked` solid bands, one on another, for parts of a
   * total; `expanded` stacked to 100%, for shares; `stream` stacked around a
   * moving centre line, for how a mix changes, with no value axis.
   */
  layout?: ChartAreaLayout;
}

export interface BarChartProps extends XYChartProps, ChartZoomProps {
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
  /**
   * `donut` (the default) is a ring, its hole free for the total; `pie` is
   * wedges with no hole, and no centre text. A pie reads a share against the
   * whole best with two or three slices.
   */
  shape?: ChartDonutShape;
  /**
   * `full` (the default) is a circle; `half` the top half, flat side down,
   * which fits a wide, short space. Slices keep their order and their share
   * of the sweep.
   */
  angle?: ChartDonutAngle;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

// A dot chart reads one row at a time, by category, and has no linked cursor.
export interface DotChartProps extends Omit<XYChartProps, "syncId"> {
  /**
   * How each value is marked: `dot` (the default) a dot alone, for values read
   * by position, where the axis need not start at zero; `lollipop` a dot on a
   * stem from zero, a lighter bar chart for many rows; `dumbbell` each row's
   * dots joined by a bar, for the gap between two values, such as before and
   * after.
   */
  variant?: ChartDotVariant;
  /**
   * `horizontal` (the default) lists rows down the plot with values across,
   * which keeps long category names readable; `vertical` puts rows across.
   */
  orientation?: ChartOrientation;
}

export interface ComposedChartProps extends Omit<XYChartProps, "series">, ChartZoomProps {
  /**
   * The series to plot, in colour and legend order. Each says how it is drawn
   * (`type`: `bar`, `line` or `area`) and, with `axis: "secondary"`, that it is
   * read against a second value axis on the right, for values in other units.
   */
  series: readonly ChartComposedSeries[];
  /** How a line or an area's edge joins its points: `monotone` (the default), `linear` or `step`. */
  curve?: ChartCurve;
  /** How the right axis, and the readout and the table for its series, write values. */
  secondaryValueFormat?: ChartValueFormat;
  /**
   * How the legend marks a series read against the right axis, after its
   * name: "Conversion rate (right axis)". Default `"right axis"`.
   */
  secondaryAxisLabel?: string;
}

export interface ScatterChartProps extends ChartFrameProps {
  data: readonly ChartDatum[];
  /** The field placing each point across: a number, or a `Date`. */
  x: string;
  /** The field placing each point up: a number. `valueFormat` writes it. */
  y: string;
  /**
   * The field sizing each point, which makes it a bubble chart: a bubble's
   * area, not its width, is in proportion to its value. Say what size means
   * in the description; the readout and the table give each value.
   */
  size?: string;
  /** The field sorting points into groups, each its own colour and legend entry, in the order they first appear. */
  group?: string;
  /** The field naming each point, which titles its readout and heads its row in the table. */
  index?: string;
  /** Names for the fields, on the axes, in the readout and in the table. Default: the field. */
  xLabel?: string;
  yLabel?: string;
  sizeLabel?: string;
  groupLabel?: string;
  /** The table's first column header, with an `index`. Default: `index`. */
  indexLabel?: string;
  /** How `x` values are written: Intl number or date options, or a function. */
  xFormat?: ChartIndexFormat;
  /** How `size` values are written. */
  sizeFormat?: ChartValueFormat;
  /** Fix either end of an axis; leave an end `undefined` for the data to set it, rounded out to a tick. */
  xDomain?: [number | undefined, number | undefined];
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across both axes. Default true. */
  grid?: boolean;
  /**
   * `"points"` (the default) draws a point per row. `"hexbin"` tiles the plot
   * with hexagons coloured by how many points each holds, for more points than
   * can be read one by one, with a scale legend in place of the groups'. A
   * hexbin needs a number `x`, and leaves out `size` and `group`.
   */
  variant?: ChartScatterVariant;
  /** About how many hexagons fit across a hexbin: fewer for coarser cells. Default 20. */
  hexbinColumns?: number;
  /** What a hexbin's cells count, in the readout, the table and the scale legend. Default "Count". */
  countLabel?: string;
  /** Groups not drawn. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface FunnelChartProps extends ChartFrameProps {
  /** One row per stage, in order: the first is where everyone starts. */
  data: readonly ChartDatum[];
  /** The field naming each stage. */
  index: string;
  /** The field holding how many reached each stage. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What they call the share of the stage before that reached a stage. Default "Conversion". */
  conversionLabel?: string;
  /** What they call the share of the first stage that reached it. Default "Overall". */
  overallLabel?: string;
  /** Each stage's value past its bar's end. Default true. */
  valueLabels?: boolean;
  /** The share of the stage before, in the band between each pair of stages. Default true. */
  conversionLabels?: boolean;
  /**
   * `horizontal` (the default) lists the stages down the plot, each bar
   * centred, so the whole narrows like a funnel; `vertical` runs them across.
   */
  orientation?: ChartOrientation;
  /** How stage names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
}

export interface DistributionChartProps extends ChartFrameProps {
  /** One row per value: its group in `index` and the value itself in `value`. */
  data: readonly ChartDatum[];
  /** The field naming each value's group. Groups are drawn in the order they first appear. */
  index: string;
  /** The field holding the values: numbers. */
  value: string;
  /**
   * How each group is drawn. `box` (the default) draws its quartiles, median,
   * whiskers and outliers; `violin` its smoothed shape, with the quartiles and
   * median inside; `ridgeline` that shape as a ridge in a row per group;
   * `beeswarm` a dot per value.
   */
  variant?: ChartDistributionVariant;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What a beeswarm dot's readout calls its value. Default: `value`. */
  valueLabel?: string;
  /**
   * Names for the summary's columns in the table and the readout: `count`,
   * `min`, `q1`, `median`, `q3`, `max` and `outliers`. Each defaults to its
   * English name ("Count", "Min", "Q1"…).
   */
  summaryLabels?: Partial<DistributionLabels>;
  /** How group names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
}

export interface RadarChartProps extends ChartFrameProps {
  /** One row per spoke, clockwise from the top. */
  data: readonly ChartDatum[];
  /** The field naming each spoke: a measure every series is scored on. */
  index: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The series to plot, each a polygon, in colour and legend order. */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How spoke names are written beyond the rim, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /**
   * The value at the outer ring; the centre is 0. Default: the largest value,
   * rounded out to a ring. Fix it when the scores have a known top, such as 5
   * on a five-point scale.
   */
  max?: number;
}

export interface RadialChartProps extends ChartFrameProps {
  /** One row per spoke, clockwise from the top, as the hours of a day run round a clock. */
  data: readonly ChartDatum[];
  /** The field naming each row, such as the hour or the month. */
  index: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The series to plot, in colour and legend order. */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How row names are written beyond the rim, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /**
   * `bar` (the default): each row's series side by side in its wedge, growing
   * out from a small hole. `line`: a line per series, closed round the dial.
   * `area`: the line over a light wash.
   */
  variant?: ChartRadialVariant;
  /** The value at the rim. Default: the largest value, rounded out to a ring. */
  max?: number;
}

export interface GaugeChartProps extends ChartFrameProps {
  /** One row per ring, the first outermost: a value against its maximum. */
  data: readonly ChartDatum[];
  /** The field naming each ring. */
  index: string;
  /** The field holding each ring's value. */
  value: string;
  /**
   * Each ring's maximum, the value its track's end stands for: a number for
   * every ring, or the field holding each ring's own, such as a goal.
   * Default, and wherever a row has none: 100.
   */
  max?: number | string;
  /** Keys of rings not drawn. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /**
   * `arc` (the default): three quarters of a turn, open at the foot, as a
   * dial reads one value. `ring`: a whole turn, for concentric rings each
   * filling toward its own goal.
   */
  shape?: ChartGaugeShape;
  /**
   * Text in the middle: a short label, and the figure it names. Default, for
   * a single ring: its value and its name; with several, none.
   */
  centerLabel?: string;
  centerValue?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The value column's header, and its name in the readout. Default: `value`. */
  valueLabel?: string;
  /** The maximum column's header. Default "Max". */
  maxLabel?: string;
  /** The share column's header. Default "Share". */
  shareLabel?: string;
}

export interface HistogramChartProps extends ChartFrameProps {
  /** One row per value: an order, a response time, a score. */
  data: readonly ChartDatum[];
  /** The field holding each row's value: a number. `valueFormat` writes it. */
  value: string;
  /**
   * How the values are spread. `histogram` (the default) counts them into
   * bins, a bar each; `density` draws a smoothed curve of their shape;
   * `ecdf` steps up to 100%, the share of values at or below each one, for
   * reading medians and percentiles.
   */
  variant?: ChartHistogramVariant;
  /**
   * The field sorting values into groups, two to four of them, each its own
   * colour and legend entry, in the order they first appear. Bars stack;
   * curves and steps overlap.
   */
  group?: string;
  /** The value's name: across the bottom, and over the table's first column. Default: `value`. */
  valueLabel?: string;
  /**
   * What is measured up the plot, and the series' name with no `group`.
   * Default "Count", "Density" or "Share at or below", by variant.
   */
  measureLabel?: string;
  /**
   * The bins: about this many, at round edges, or `{ width }`, bins of exactly
   * that width. The table's rows and the keyboard's steps in every variant.
   * Default: Freedman–Diaconis, never fewer than Sturges' count.
   */
  bins?: ChartHistogramBins;
  /** The density's kernel width, in the value's units. Default: Silverman's rule, per group. */
  bandwidth?: number;
  /** Gridlines across the measure's axis. Default true. */
  grid?: boolean;
  /** Groups not drawn. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface NetworkChartProps extends ChartFrameProps {
  /**
   * One row per node. A row with no id, or an id already taken, is left out,
   * and so are its links.
   */
  data: readonly ChartDatum[];
  /**
   * One row per link, naming the nodes at its two ends by id. A link whose end
   * no node has, with the same node at both ends, or between two nodes already
   * linked, either way round, is left out.
   */
  links: readonly ChartDatum[];
  /** The node field holding each node's id, which is also its name. */
  index: string;
  /** The node field sorting nodes into groups, each its own colour and legend entry, in the order they first appear. */
  group?: string;
  /** The link field naming one end. */
  source: string;
  /** The link field naming the other end. */
  target: string;
  /** A numeric link field: a bigger value draws a wider line, and the table gives it. */
  value?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the readout and the table call a node's group. Default: `group`. */
  groupLabel?: string;
  /** What the table calls a link's value. Default: `value`. */
  valueLabel?: string;
  /** What the readout and the table call a node's link count. Default "Links". */
  linksLabel?: string;
  /** What the table calls the nodes at the other end of a node's links. Default "Linked to". */
  linkedToLabel?: string; /** Groups not drawn, with their nodes' links. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface SankeyChartProps extends ChartFrameProps {
  /**
   * One row per flow: where it comes from, where it goes and how much. The
   * nodes are every name the rows mention. A row with no end, an amount of 0
   * or less, the same name at both ends, or that would close a loop is left
   * out of the plot and the table.
   */
  data: readonly ChartDatum[];
  /** The field naming where each flow comes from. */
  source: string;
  /** The field naming where it goes. */
  target: string;
  /** The field holding how much flows. */
  value: string;
  /** The table's first column header. Default: `source`. */
  sourceLabel?: string;
  /** The table's column naming where each flow goes. Default: `target`. */
  targetLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What a node's readout calls what flows into it. Default "In". */
  inLabel?: string;
  /** What it calls what flows out of it. Default "Out". */
  outLabel?: string;
  /**
   * The order nodes sit in, top to bottom, within each column, by name. Names
   * not listed follow, in the order the rows first name them. Default: the
   * layout orders each column so flows cross as little as it can.
   */
  nodeOrder?: readonly string[];
}

export interface TreeChartProps extends ChartFrameProps {
  /**
   * One row per node, naming its parent. A row with no parent is a root;
   * more than one makes a forest. A row with no name, a name already taken,
   * a parent no row names, or a parent that loops back to it is left out of
   * the plot and the table, with the rows below it.
   */
  data: readonly ChartDatum[];
  /** The field naming each node. Names are unique. */
  index: string;
  /** The field naming each node's parent. Default `"parent"`. */
  parent?: string;
  /** A numeric field, for the readout and the table. A parent without one sums its children's. */
  value?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the readout and the table call a node's parent. Default "Parent". */
  parentLabel?: string;
  /** What they call how deep a node is, 1 for a root. Default "Level". */
  levelLabel?: string;
  /** What they call the value. Default: `value`. */
  valueLabel?: string;
  /**
   * `horizontal` (the default) runs the levels left to right, each node a dot
   * with its name beside it. `vertical` is an org chart: the levels top to
   * bottom, each node a box with its name inside.
   */
  orientation?: TreeOrientation;
}

export interface GanttChartProps extends ChartFrameProps {
  /** One row per task, in the order they read down the chart. */
  data: readonly ChartDatum[];
  /** The field naming each task. */
  index: string;
  /**
   * The field holding when each task starts: a `Date`, a number of ms since
   * the epoch, or a date string. A date alone (`"2026-03-03"`) is that day's
   * local midnight.
   */
  start: string;
  /**
   * The field holding when each task ends, as `start`. A task from 3 March
   * to 7 March lasts four days; one that ends as it starts is a milestone. A
   * task missing either end, or ending before it starts, keeps its row with
   * no bar.
   */
  end: string;
  /** The field grouping the tasks: each group takes a colour and a legend entry, in the order they first appear. */
  group?: string;
  /**
   * The least height of the plot, in px. Default 240. With more tasks than
   * it holds at 32px a row, the plot grows to fit them.
   */
  height?: number;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** Names for the fields, in the readout and in the table. Default: `group`, "Start", "End" and "Duration". */
  groupLabel?: string;
  startLabel?: string;
  endLabel?: string;
  durationLabel?: string;
  /**
   * How the readout and the table write a time: Intl date options, or a
   * function of the `Date`. Default: the medium date, with the hour when any
   * task's time is not a midnight. The axis writes its ticks to their
   * interval ("Mar 3", "Mar", "2026").
   */
  dateFormat?: GanttDateFormat;
  /** Gridlines at the time axis' ticks. Default true. */
  grid?: boolean;
  /**
   * Times to read the tasks against: a "Today" line, a code-freeze band.
   * Each takes a time as `start` does, is drawn across the plot with its
   * label above it, and is listed under the table.
   */
  references?: readonly ChartReference[];
  /** Groups whose bars are not drawn; their tasks keep their rows. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface HeatmapChartProps extends ChartFrameProps {
  /** One row per cell: its column, its row and its value. */
  data: readonly ChartDatum[];
  /** The field naming each cell's column. Columns take the order their names first appear in. */
  x: string;
  /** The field naming each cell's row. Rows take the order their names first appear in. */
  y: string;
  /** The field holding each cell's value. A cell with no number is drawn empty. */
  value: string;
  /** The table's first column header, naming the rows. Default: `y`. */
  yLabel?: string;
  /** What the scale legend, the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /**
   * `sequential` (the default) shades amounts in 7 steps from the least to the
   * most; `diverging` shades signed values in 9 steps either side of 0.
   */
  colorScale?: ChartScaleKind;
  /** Each cell's value written in it, where it fits. Default false. */
  valueLabels?: boolean;
  /** How column names are written on the axis, in the table and in the readout. */
  xFormat?: ChartIndexFormat;
  /** How row names are written. */
  yFormat?: ChartIndexFormat;
}

export interface WaffleChartProps extends ChartFrameProps {
  /** One row per part. */
  data: readonly ChartDatum[];
  /** The field naming each part. */
  index: string;
  /** The field holding each part's size. */
  value: string;
  /**
   * What the whole grid of 100 squares stands for. Default: the parts' sum.
   * Above it, the squares past the parts are left unfilled, for one share
   * against its whole: 73 of 100 members renewed. A total below the sum is
   * ignored.
   */
  total?: number;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's value column header. Default: `value`. */
  valueLabel?: string;
  /** The table's share column header. Default "Share". */
  shareLabel?: string;
  /** The part that collects everything past the seventh, when there are more than eight. Default "Other". */
  otherLabel?: string;
  /** Part names not drawn. The legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface MarimekkoChartProps extends ChartFrameProps {
  /** One row per column, left to right: its name in `index`, and a value for each series. */
  data: readonly ChartDatum[];
  /** The field naming each column. */
  index: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /**
   * The series cut into each column, bottom to top, in colour and legend order.
   * A column is as wide as the sum of its series' values, and each series'
   * cell as tall as its share of that. A missing or negative value counts as 0.
   */
  series: readonly ChartSeries[];
  /** Keys of series not drawn. Bindable; the legend toggles them, and the columns are laid out again from the rest. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** How column names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /** The table's series column header. Default "Series". */
  seriesLabel?: string;
  /** The table's value column header. Default "Value". */
  valueLabel?: string;
  /** What the readout and the table call a cell's share of its column. Default "Share of column". */
  columnShareLabel?: string;
  /** What they call its share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each cell's share of its column inside it, where it fits whole. Default true. */
  labels?: boolean;
  /** Gridlines across the share axis. Default true. */
  grid?: boolean;
}

export interface SunburstChartProps extends ChartFrameProps {
  /**
   * One row per node, flat: a parent and its children are rows alike, each
   * naming its parent in the `parent` field. A row with no parent is a
   * top-level branch; a single one with children is the whole, and its
   * children are the branches.
   */
  data: readonly ChartDatum[];
  /** The field naming each node. Names are unique across the whole hierarchy. */
  index: string;
  /** The field holding each node's parent's name. Default `"parent"`. */
  parent?: string;
  /** The field holding each leaf's size. A parent without one is the sum of its children. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's parent column header. Default "Parent". */
  parentLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What they call a node's share of its parent's value. Default "Share of parent". */
  parentShareLabel?: string;
  /** What they call a node's share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each arc's name inside it, along or across its ring, where it fits whole. Default true. */
  labels?: boolean;
  /** Top-level branches not drawn, by name. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface TreemapChartProps extends ChartFrameProps {
  /**
   * One row per node, flat: a parent and its children are rows alike, each
   * naming its parent in the `parent` field. A row with no parent is a
   * top-level branch; a single one with children is the whole, and its
   * children are the branches.
   */
  data: readonly ChartDatum[];
  /** The field naming each node. Names are unique across the whole hierarchy. */
  index: string;
  /** The field holding each node's parent's name. Default `"parent"`. */
  parent?: string;
  /** The field holding each leaf's size. A parent without one is the sum of its children. */
  value: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's parent column header. Default "Parent". */
  parentLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** What they call a node's share of its parent's value. Default "Share of parent". */
  parentShareLabel?: string;
  /** What they call a node's share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each tile's name and value inside it, where they fit whole. Default true. */
  labels?: boolean;
  /**
   * A strip across the top of each parent's area with its name, its tiles
   * below, so groups under the top level read too. Off by default, when the
   * branches' colours alone group the tiles.
   */
  nested?: boolean;
  /** Top-level branches not drawn, by name. Bindable; the legend toggles them. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
}

export interface WaterfallChartProps extends ChartFrameProps {
  /** One row per step, in order. */
  data: readonly ChartDatum[];
  /** The field naming each step. */
  index: string;
  /** The field holding each step's change: positive up, negative down. */
  value: string;
  /**
   * The field that marks a total: a row where it is true draws a bar from 0
   * to the running total, such as a subtotal or the final result. A total
   * with a value of its own sets the running total to it, as an opening
   * balance does; without one it shows the sum so far.
   */
  total?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** The table's change column header. Default "Change". */
  valueLabel?: string;
  /** What the legend and the readout call a step up. Default "Increase". */
  increaseLabel?: string;
  /** What they call a step down. Default "Decrease". */
  decreaseLabel?: string;
  /**
   * What they call a total, and the running total after each change, which
   * the readout and the table's last column give. Default "Total".
   */
  totalLabel?: string;
  /** Each step's value past its bar's end: a change with its sign, a total as it is. Default true. */
  valueLabels?: boolean;
  /**
   * `vertical` (the default) runs steps across with values up; `horizontal`
   * lists them down the plot, which keeps long step names readable.
   */
  orientation?: ChartOrientation;
  /** How step names are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /** Fix either end of the value axis; leave an end `undefined` for the data to set it, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. Default true. */
  grid?: boolean;
  /**
   * Lines and bands to read the steps against: a target, a threshold. Each is
   * drawn with its label and listed under the table. On the value axis by
   * default; `axis: "index"` places one at a step instead.
   */
  references?: readonly ChartReference[];
  /** Kinds of step whose bars are not drawn: `increase`, `decrease`, `total`. Bindable; the legend toggles them. */
  hiddenSeries?: readonly ChartWaterfallKind[];
  defaultHiddenSeries?: readonly ChartWaterfallKind[];
  onHiddenSeriesChange?: (hidden: ChartWaterfallKind[]) => void;
}

export interface CandlestickChartProps extends ChartFrameProps, ChartZoomProps {
  /** One row per period (a day, a week), in order. A row missing any of its four values has no candle. */
  data: readonly ChartDatum[];
  /** The field naming each period. */
  index: string;
  /** The field holding each period's first value. Default "open". */
  open?: string;
  /** The field holding its highest. Default "high". */
  high?: string;
  /** The field holding its lowest. Default "low". */
  low?: string;
  /** The field holding its last. Default "close". */
  close?: string;
  /** The table's first column header. Default: `index`. */
  indexLabel?: string;
  /** What the table and the readout call a period's first value. Default "Open". */
  openLabel?: string;
  /** What they call its highest. Default "High". */
  highLabel?: string;
  /** What they call its lowest. Default "Low". */
  lowLabel?: string;
  /** What they call its last. Default "Close". */
  closeLabel?: string;
  /** What the legend and the readout call a candle that closed at or above its open. Default "Up". */
  upLabel?: string;
  /** What they call one that closed below. Default "Down". */
  downLabel?: string;
  /** How periods are written on the axis, in the table and in the readout. */
  indexFormat?: ChartIndexFormat;
  /**
   * Fix either end of the value axis; leave an end `undefined` for the data to
   * set it, rounded out to a tick. The axis starts where the prices do, not
   * at 0.
   */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. Default true. */
  grid?: boolean;
  /**
   * Lines and bands to read the prices against: a target, a range. Each is
   * drawn with its label and listed under the table. On the value axis by
   * default; `axis: "index"` places one at a period instead.
   */
  references?: readonly ChartReference[];
  /** Kinds of candle not drawn: `up`, `down`. The legend toggles them. Bindable. */
  hiddenSeries?: readonly ChartCandlestickKind[];
  defaultHiddenSeries?: readonly ChartCandlestickKind[];
  onHiddenSeriesChange?: (hidden: ChartCandlestickKind[]) => void;
  /**
   * Link this chart's cursor to every chart on the page with the same id:
   * hovering or stepping one reads out the same index value on the others, by
   * value, so small multiples can be read across. A chart without that value
   * shows nothing. Pinning and the spoken readout stay with the chart driven.
   */
  syncId?: string;
}

export interface SparklineProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  label: string;
  data: readonly ChartDatum[];
  value: string;
  index?: string;
  /**
   * `line` (the default); `area` for a wash under the line; `bar` for a
   * column per value from zero, for counts in separate periods, such as a
   * day's orders, where a line would suggest values between them.
   */
  variant?: ChartSparklineVariant;
  /** A palette slot, or `"brand"` for the theme's brand colour. Default 1. */
  color?: SparklineColor;
  height?: number;
  trendLabel?: string;
  valueFormat?: ChartValueFormat;
  /** Locale for every number and date. Default: the nearest LocaleProvider's, else en-US. */
  locale?: string;
  class?: string;
}

export interface MapChartProps extends ChartFrameProps {
  /**
   * The shapes, as TopoJSON: `worldCountries` or `usStates` from
   * `@ui-organized/charts-core/maps`, or any topology of your own. Required,
   * so no map data reaches a page that doesn't draw one.
   */
  topology: ChartTopology;
  /** Which of the topology's objects to draw (`"countries"`, `"land"`, `"states"`). Default: its first. */
  object?: string;
  /** One row per area, place or route. */
  data: readonly ChartDatum[];
  /**
   * What the map draws. `choropleth` (the default) fills each area by its
   * value; `bubble` sizes a circle at each place; `routes` draws a
   * great-circle arc between two places; `vectors` points an arrow at each
   * place.
   */
  variant?: ChartMapVariant;
  /**
   * How the sphere is laid flat: `equalEarth` (the default), `mercator`,
   * `albersUsa` for the United States, or `globe`, which the reader turns by
   * dragging, by Shift and the arrow keys, or by stepping to a value.
   */
  projection?: ChartMapProjection;
  /** `[longitude, latitude]` to centre on. A flat world map takes only the longitude. */
  center?: readonly [number, number];
  /** Lines of latitude and longitude every 10°, on a whole-world projection. Default true. */
  graticule?: boolean;
  /** The field naming each row: its area on a choropleth, its place on a bubble or vector map. */
  index?: string;
  /** What a choropleth's `index` matches on each shape: its `id` (the default), or a property, such as `"name"`. */
  match?: string;
  /** The field holding each row's value: an area's colour, a bubble's size, a route's width, an arrow's length. */
  value: string;
  /** The table's first column header. Default: `index`, or `from` for routes. */
  indexLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** The fields holding a bubble's or an arrow's longitude and latitude. Default `"lon"` and `"lat"`. */
  lon?: string;
  lat?: string;
  /** Their columns' headers. Default "Longitude" and "Latitude". */
  lonLabel?: string;
  latLabel?: string;
  /** The field holding where each arrow points, in degrees clockwise from north. */
  direction?: string;
  /** What the table and the readout call the direction. Default "Direction". */
  directionLabel?: string;
  /** The fields naming each route's start and end, each a key of `places`. */
  from?: string;
  to?: string;
  /** Their columns' headers. Default: the fields. */
  fromLabel?: string;
  toLabel?: string;
  /** Where each place a route names is, as `[longitude, latitude]`. */
  places?: Readonly<Record<string, readonly [number, number]>>;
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
