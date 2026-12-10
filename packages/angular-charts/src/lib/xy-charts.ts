import { Component, Directive, computed, input } from "@angular/core";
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
  type XYChartSpec,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * Line, area and bar share everything but the marks; React's XYChart is the twin.
 * Exported from this module only because the docs' source parser reads inputs
 * off exported classes (`parseAngularMembers`); public-api.ts leaves it out.
 */
@Directive()
export abstract class UioXYChart extends UioChartBase {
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

  protected abstract override readonly kind: XYChartSpec["kind"];
  protected abstract readonly marks: () => Pick<
    XYChartSpec,
    "curve" | "layout" | "orientation" | "valueLabels"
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
        locale: this.locale(),
        tooltip: this.tooltip(),
        height: this.height(),
        ...this.marks(),
      },
      this.hidden(),
    ),
  );
}

/**
 * Values over an ordered index: one 2px line per series, with a crosshair that
 * reads every series at once. `<figure uioLineChart …>`.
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
  protected readonly marks = () => ({ curve: this.curve() });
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
  readonly valueLabels = input<boolean | undefined>(undefined);
  protected readonly marks = () => ({
    layout: this.layout(),
    orientation: this.orientation(),
    valueLabels: this.valueLabels(),
  });
}
