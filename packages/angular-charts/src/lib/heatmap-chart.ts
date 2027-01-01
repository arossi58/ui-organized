import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  heatmapChartModel,
  heatmapRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartScaleKind,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * A value for each pair of two categories, as a grid of cells shaded by the
 * value: sessions by weekday and hour, change by region and month. A scale
 * legend keys the shades, a missing cell is left empty, and the table lists
 * the grid row by row. `<figure uioHeatmapChart …>`.
 */
@Component({
  selector: "figure[uioHeatmapChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioHeatmapChart extends UioChartBase {
  protected readonly kind = "heatmap" as const;
  protected readonly renderer = heatmapRenderer;
  /** One row per cell: its column, its row and its value. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each cell's column. Columns take the order their names first appear in. */
  readonly x = input.required<string>();
  /** The field naming each cell's row. Rows take the order their names first appear in. */
  readonly y = input.required<string>();
  /** The field holding each cell's value. A cell with no number is drawn empty. */
  readonly value = input.required<string>();
  /** The table's first column header, naming the rows. Default: `y`. */
  readonly yLabel = input<string | undefined>(undefined);
  /** What the scale legend, the table and the readout call the value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /**
   * `sequential` (the default) shades amounts in 7 steps from the least to the
   * most; `diverging` shades signed values in 9 steps either side of 0.
   */
  readonly colorScale = input<ChartScaleKind | undefined>(undefined);
  /** Each cell's value written in it, where it fits. Default false. */
  readonly valueLabels = input<boolean | undefined>(undefined);
  /** How column names are written on the axis, in the table and in the readout. */
  readonly xFormat = input<ChartIndexFormat | undefined>(undefined);
  /** How row names are written. */
  readonly yFormat = input<ChartIndexFormat | undefined>(undefined);

  protected readonly model = computed(() =>
    heatmapChartModel(
      {
        data: this.data(),
        x: this.x(),
        y: this.y(),
        value: this.value(),
        yLabel: this.yLabel(),
        valueLabel: this.valueLabel(),
        colorScale: this.colorScale(),
        valueLabels: this.valueLabels(),
        xFormat: this.xFormat(),
        yFormat: this.yFormat(),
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
