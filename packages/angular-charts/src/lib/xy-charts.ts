import {
  Component,
  Directive,
  booleanAttribute,
  computed,
  input,
  numberAttribute,
} from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  xyChartModel,
  xyRenderer,
  type ChartAreaLayout,
  type ChartBarLayout,
  type ChartCurve,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartOrientation,
  type ChartReference,
  type ChartSeries,
  type ChartSeriesBand,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioZoomChartBase } from "./chart-base.js";

/**
 * A number from a binding or a static attribute (`window="30"`), left
 * `undefined` when absent, where `numberAttribute` would make it `NaN`.
 */
const optionalNumber = (value: unknown): number | undefined =>
  value == null || value === "" ? undefined : numberAttribute(value);

/**
 * Line, area and bar share everything but the marks; React's XYChart is the twin.
 * Exported from this module only because the docs' source parser reads inputs
 * off exported classes (`parseAngularMembers`); public-api.ts leaves it out.
 */
@Directive()
export abstract class UioXYChart extends UioZoomChartBase {
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field each row is placed by: a category, a number or a `Date`. */
  readonly index = input.required<string>();
  readonly indexLabel = input<string | undefined>(undefined);
  /** The series to plot, in colour and legend order. */
  readonly series = input.required<readonly ChartSeries[]>();
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  readonly yDomain = input<[number | undefined, number | undefined] | undefined>(undefined);
  readonly grid = input<boolean | undefined>(undefined);
  /**
   * Lines and bands to read the data against: a target, a threshold, a launch.
   * Each is drawn with its label and listed under the table. On the value axis
   * by default; `axis: "index"` places one at an index value instead.
   */
  readonly references = input<readonly ChartReference[] | undefined>(undefined);
  /**
   * Link this chart's cursor to every chart on the page with the same id:
   * hovering or stepping one reads out the same index value on the others, by
   * value, so small multiples can be read across. A chart without that value
   * shows nothing. Pinning and the spoken readout stay with the chart driven.
   */
  readonly syncId = input<string | undefined>(undefined);

  protected abstract override readonly kind: XYChartSpec["kind"];
  protected abstract readonly marks: () => Pick<
    XYChartSpec,
    | "curve"
    | "layout"
    | "orientation"
    | "valueLabels"
    | "points"
    | "endLabels"
    | "yReverse"
    | "window"
    | "bands"
  >;
  protected readonly renderer = xyRenderer;

  protected readonly model = computed(() =>
    xyChartModel(
      {
        kind: this.kind,
        data: this.data(),
        index: this.index(),
        indexLabel: this.indexLabel(),
        series: this.series(),
        indexFormat: this.indexFormat(),
        yDomain: this.yDomain(),
        grid: this.grid(),
        references: this.references(),
        legend: this.legend(),
        valueFormat: this.valueFormat(),
        locale: this.resolvedLocale(),
        tooltip: this.tooltip(),
        syncId: this.syncId(),
        height: this.height(),
        ...this.marks(),
        ...this.zoomInput(),
      },
      this.hidden(),
    ),
  );
}

/**
 * Values over an ordered index: one 2px line per series, with a crosshair that
 * reads every series at once. With `points` and `endLabels` it draws a slope
 * or, with `yReverse`, a rank; `bands` adds a forecast's range, and `window`
 * keeps a live chart to its latest rows. `<figure uioLineChart …>`.
 */
@Component({
  selector: "figure[uioLineChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioLineChart extends UioXYChart {
  protected readonly kind = "line" as const;
  readonly curve = input<ChartCurve | undefined>(undefined);
  /** Mark every value with a dot, for few rows whose values matter one by one: a slope or a rank. */
  readonly points = input(false, { transform: booleanAttribute });
  /**
   * Name each series, with its last value, beside its line's last point. Labels
   * that would overlap move apart. Use it instead of colour-matching when the
   * lines cross or end close together; the legend stays.
   */
  readonly endLabels = input(false, { transform: booleanAttribute });
  /**
   * Run the value axis downwards, so the least value is at the top: a rank,
   * first place highest. Pair it with `yDomain` set to the ranks' ends.
   */
  readonly yReverse = input(false, { transform: booleanAttribute });
  /**
   * Draw only the last `window` rows, so a live chart keeps a fixed span as rows
   * arrive; the table holds the same rows. A chart that updates on its own needs
   * a control to pause it. With `zoom`, the window is where the chart starts:
   * the brush reaches every row, and so does the table.
   */
  readonly window = input(undefined, { transform: optionalNumber });
  /**
   * A range around a series' line, such as a forecast's interval, read from two
   * fields of each row and drawn as a tint of the series' colour. Each is a
   * column in the table and a row in the readout. A row missing a bound has none.
   */
  readonly bands = input<readonly ChartSeriesBand[] | undefined>(undefined);
  protected readonly marks = () => ({
    curve: this.curve(),
    points: this.points(),
    endLabels: this.endLabels(),
    yReverse: this.yReverse(),
    window: this.window(),
    bands: this.bands(),
  });
}

/** A line chart with a light wash under each line, or stacked bands of solid colour. `<figure uioAreaChart …>`. */
@Component({
  selector: "figure[uioAreaChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioAreaChart extends UioXYChart {
  protected readonly kind = "area" as const;
  readonly curve = input<ChartCurve | undefined>(undefined);
  /**
   * How series share the plot: `overlap` (the default) a light wash under each
   * line, from zero; `stacked` solid bands, one on another, for parts of a
   * total; `expanded` stacked to 100%, for shares; `stream` stacked around a
   * moving centre line, for how a mix changes, with no value axis.
   */
  readonly layout = input<ChartAreaLayout | undefined>(undefined);
  protected readonly marks = () => ({ curve: this.curve(), layout: this.layout() });
}

/** Amounts compared across categories: grouped, stacked, expanded or diverging, vertical or horizontal. `<figure uioBarChart …>`. */
@Component({
  selector: "figure[uioBarChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioBarChart extends UioXYChart {
  protected readonly kind = "bar" as const;
  /**
   * How series share a row: `grouped` (the default) side by side; `stacked`
   * added into one bar; `expanded` stacked to 100%, for shares; `diverging`
   * either side of zero, for answers on a scale, the first half of the series
   * below and the rest above, coloured from the diverging scale.
   */
  readonly layout = input<ChartBarLayout | undefined>(undefined);
  readonly orientation = input<ChartOrientation | undefined>(undefined);
  /**
   * Name each bar's value at its end; stacked, each stack's total. Labels that
   * would overlap are left out; the readout and table have every value. Not on
   * the `expanded` or `diverging` layouts.
   */
  readonly valueLabels = input(false, { transform: booleanAttribute });
  protected readonly marks = () => ({
    layout: this.layout(),
    orientation: this.orientation(),
    valueLabels: this.valueLabels(),
  });
}
