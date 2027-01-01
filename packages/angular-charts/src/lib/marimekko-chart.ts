import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  marimekkoChartModel,
  marimekkoRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartSeries,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Shares of a whole in two directions: a column per row, as wide as its share
 * of the whole, cut into a cell per series, as tall as its share of the
 * column, so each cell's area is its share of the whole. The legend hides a series, and
 * the columns are laid out again from the rest. `<figure uioMarimekkoChart …>`.
 */
@Component({
  selector: "figure[uioMarimekkoChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioMarimekkoChart extends UioSeriesChartBase {
  protected readonly kind = "marimekko" as const;
  protected readonly renderer = marimekkoRenderer;
  /** One row per column, left to right: its name in `index`, and a value for each series. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each column. */
  readonly index = input.required<string>();
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /**
   * The series cut into each column, bottom to top, in colour and legend order.
   * A column is as wide as the sum of its series' values, and each series'
   * cell as tall as its share of that. A missing or negative value counts as 0.
   */
  readonly series = input.required<readonly ChartSeries[]>();
  /** How column names are written on the axis, in the table and in the readout. */
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  /** The table's series column header. Default "Series". */
  readonly seriesLabel = input<string | undefined>(undefined);
  /** The table's value column header. Default "Value". */
  readonly valueLabel = input<string | undefined>(undefined);
  /** What the readout and the table call a cell's share of its column. Default "Share of column". */
  readonly columnShareLabel = input<string | undefined>(undefined);
  /** What they call its share of the whole. Default "Share of total". */
  readonly totalShareLabel = input<string | undefined>(undefined);
  /** Each cell's share of its column inside it, where it fits whole. Default true. */
  readonly labels = input<boolean | undefined>(undefined);
  /** Gridlines across the share axis. Default true. */
  readonly grid = input<boolean | undefined>(undefined);

  protected readonly model = computed(() =>
    marimekkoChartModel(
      {
        data: this.data(),
        index: this.index(),
        indexLabel: this.indexLabel(),
        series: this.series(),
        indexFormat: this.indexFormat(),
        seriesLabel: this.seriesLabel(),
        valueLabel: this.valueLabel(),
        columnShareLabel: this.columnShareLabel(),
        totalShareLabel: this.totalShareLabel(),
        labels: this.labels(),
        grid: this.grid(),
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
