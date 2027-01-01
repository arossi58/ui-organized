import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  composedChartModel,
  composedRenderer,
  type ChartComposedSeries,
  type ChartCurve,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartReference,
  type ChartValueFormat,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioZoomChartBase } from "./chart-base.js";

/**
 * Bars, lines and areas over one index, for measures read together: sessions
 * as bars with their conversion rate as a line. A series in other units can
 * be read against a second value axis on the right, whose ticks fall on the
 * left axis' gridlines. `<figure uioComposedChart …>`.
 */
@Component({
  selector: "figure[uioComposedChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioComposedChart extends UioZoomChartBase {
  protected readonly kind = "composed" as const;
  protected readonly renderer = composedRenderer;
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field each row is placed by: a category, a number or a `Date`. */
  readonly index = input.required<string>();
  readonly indexLabel = input<string | undefined>(undefined);
  /**
   * The series to plot, in colour and legend order. Each says how it is drawn
   * (`type`: `bar`, `line` or `area`) and, with `axis: "secondary"`, that it is
   * read against a second value axis on the right, for values in other units.
   */
  readonly series = input.required<readonly ChartComposedSeries[]>();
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
  /** How a line or an area's edge joins its points: `monotone` (the default), `linear` or `step`. */
  readonly curve = input<ChartCurve | undefined>(undefined);
  /** How the right axis, and the readout and the table for its series, write values. */
  readonly secondaryValueFormat = input<ChartValueFormat | undefined>(undefined);
  /**
   * How the legend marks a series read against the right axis, after its
   * name: "Conversion rate (right axis)". Default `"right axis"`.
   */
  readonly secondaryAxisLabel = input<string | undefined>(undefined);

  protected readonly model = computed(() =>
    composedChartModel(
      {
        data: this.data(),
        index: this.index(),
        indexLabel: this.indexLabel(),
        series: this.series(),
        indexFormat: this.indexFormat(),
        yDomain: this.yDomain(),
        grid: this.grid(),
        references: this.references(),
        curve: this.curve(),
        secondaryValueFormat: this.secondaryValueFormat(),
        secondaryAxisLabel: this.secondaryAxisLabel(),
        legend: this.legend(),
        valueFormat: this.valueFormat(),
        locale: this.resolvedLocale(),
        tooltip: this.tooltip(),
        syncId: this.syncId(),
        height: this.height(),
        ...this.zoomInput(),
      },
      this.hidden(),
    ),
  );
}
