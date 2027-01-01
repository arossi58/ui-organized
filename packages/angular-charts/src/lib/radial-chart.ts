import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  radialChartModel,
  radialRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartRadialVariant,
  type ChartSeries,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Values round a clock face: each row a spoke, clockwise from the top, so a
 * cycle such as the hours of a day reads as it turns. Bars stand in each
 * row's wedge, or each series is a line closed round the dial; hovering a
 * wedge reads every series' value in it. `<figure uioRadialChart …>`.
 */
@Component({
  selector: "figure[uioRadialChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioRadialChart extends UioSeriesChartBase {
  protected readonly kind = "radial" as const;
  protected readonly renderer = radialRenderer;
  /** One row per spoke, clockwise from the top, as the hours of a day run round a clock. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each row, such as the hour or the month. */
  readonly index = input.required<string>();
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** The series to plot, in colour and legend order. */
  readonly series = input.required<readonly ChartSeries[]>();
  /** How row names are written beyond the rim, in the table and in the readout. */
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  /**
   * `bar` (the default): each row's series side by side in its wedge, growing
   * out from a small hole. `line`: a line per series, closed round the dial.
   * `area`: the line over a light wash.
   */
  readonly variant = input<ChartRadialVariant | undefined>(undefined);
  /** The value at the rim. Default: the largest value, rounded out to a ring. */
  readonly max = input<number | undefined>(undefined);

  protected readonly model = computed(() =>
    radialChartModel(
      {
        data: this.data(),
        index: this.index(),
        indexLabel: this.indexLabel(),
        series: this.series(),
        indexFormat: this.indexFormat(),
        variant: this.variant(),
        max: this.max(),
        legend: this.legend(),
        valueFormat: this.valueFormat(),
        locale: this.resolvedLocale(),
        tooltip: this.tooltip(),
        height: this.height(),
      },
      this.hidden(),
    ),
  );
}
