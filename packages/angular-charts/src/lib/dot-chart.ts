import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  dotChartModel,
  dotRenderer,
  type ChartDatum,
  type ChartDotVariant,
  type ChartIndexFormat,
  type ChartOrientation,
  type ChartReference,
  type ChartSeries,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Values compared across categories, a dot for each: a dot plot, a lollipop
 * on a stem from zero, or a dumbbell joining two values in a row. Rows run
 * down the plot in the data's order; hovering anywhere along one reads all of
 * its values. `<figure uioDotChart …>`.
 */
@Component({
  selector: "figure[uioDotChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioDotChart extends UioSeriesChartBase {
  protected readonly kind = "dot" as const;
  protected readonly renderer = dotRenderer;
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field each row is named by: rows sit evenly, in the data's order. */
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
   * How each value is marked: `dot` (the default) a dot alone, for values read
   * by position, where the axis need not start at zero; `lollipop` a dot on a
   * stem from zero, a lighter bar chart for many rows; `dumbbell` each row's
   * dots joined by a bar, for the gap between two values, such as before and
   * after.
   */
  readonly variant = input<ChartDotVariant | undefined>(undefined);
  /**
   * `horizontal` (the default) lists rows down the plot with values across,
   * which keeps long category names readable; `vertical` puts rows across.
   */
  readonly orientation = input<ChartOrientation | undefined>(undefined);

  protected readonly model = computed(() =>
    dotChartModel(
      {
        data: this.data(),
        index: this.index(),
        indexLabel: this.indexLabel(),
        series: this.series(),
        indexFormat: this.indexFormat(),
        yDomain: this.yDomain(),
        grid: this.grid(),
        references: this.references(),
        variant: this.variant(),
        orientation: this.orientation(),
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
