import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  radarChartModel,
  radarRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartSeries,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Several series scored on the same measures, each a polygon over spokes that
 * run clockwise from the top, so their shapes compare at a glance. Rings mark
 * the values from 0 at the centre; hovering near a spoke reads every series'
 * value on it. `<figure uioRadarChart …>`.
 */
@Component({
  selector: "figure[uioRadarChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioRadarChart extends UioSeriesChartBase {
  protected readonly kind = "radar" as const;
  protected readonly renderer = radarRenderer;
  /** One row per spoke, clockwise from the top. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each spoke: a measure every series is scored on. */
  readonly index = input.required<string>();
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** The series to plot, each a polygon, in colour and legend order. */
  readonly series = input.required<readonly ChartSeries[]>();
  /** How spoke names are written beyond the rim, in the table and in the readout. */
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  /**
   * The value at the outer ring; the centre is 0. Default: the largest value,
   * rounded out to a ring. Fix it when the scores have a known top, such as 5
   * on a five-point scale.
   */
  readonly max = input<number | undefined>(undefined);

  protected readonly model = computed(() =>
    radarChartModel(
      {
        data: this.data(),
        index: this.index(),
        indexLabel: this.indexLabel(),
        series: this.series(),
        indexFormat: this.indexFormat(),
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
