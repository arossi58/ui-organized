import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type {
  ChartAreaLayout,
  ChartBarLayout,
  ChartColor,
  ChartComposedMark,
  ChartComposedSeries,
  ChartCurve,
  ChartDatum,
  ChartDonutAngle,
  ChartDonutShape,
  ChartDotVariant,
  ChartIndexFormat,
  ChartOrientation,
  ChartReference,
  ChartSeries,
  ChartSeriesBand,
  ChartSparklineVariant,
  ChartValueFormat,
  ChartView,
  ChartWaterfallKind,
  SparklineColor,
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
  /** Dims a drawn chart while it reloads; a first load shows a skeleton. */
  loading?: boolean;
  /** Shown in the plot's place when `data` is empty. Default: a small "No data" empty state. */
  empty?: Snippet;
  valueFormat?: ChartValueFormat;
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
}

export interface LineChartProps extends XYChartProps {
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
   * a control to pause it.
   */
  window?: number;
  /**
   * A range around a series' line, such as a forecast's interval, read from two
   * fields of each row and drawn as a tint of the series' colour. Each is a
   * column in the table and a row in the readout. A row missing a bound has none.
   */
  bands?: readonly ChartSeriesBand[];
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

export interface DotChartProps extends XYChartProps {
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

export interface ComposedChartProps extends Omit<XYChartProps, "series"> {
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
  locale?: string;
  class?: string;
}

export type {
  ChartColor,
  ChartComposedMark,
  ChartComposedSeries,
  ChartDatum,
  ChartDonutAngle,
  ChartDonutShape,
  ChartDotVariant,
  ChartIndexFormat,
  ChartReference,
  ChartSeries,
  ChartSeriesBand,
  ChartValueFormat,
  ChartView,
  ChartWaterfallKind,
  SparklineColor,
};
