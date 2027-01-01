import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  OTHER_LABEL,
  donutChartModel,
  donutRenderer,
  type ChartDatum,
  type ChartDonutAngle,
  type ChartDonutShape,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Parts of one whole, as slices of a ring. Past eight slices the smallest fold
 * into Other. `shape="pie"` draws wedges with no hole, and `angle="half"` the
 * top half alone. `<figure uioDonutChart …>`.
 */
@Component({
  selector: "figure[uioDonutChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioDonutChart extends UioSeriesChartBase {
  protected readonly kind = "donut" as const;
  protected readonly renderer = donutRenderer;
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each slice. */
  readonly index = input.required<string>();
  /** The field holding each slice's size. */
  readonly value = input.required<string>();
  readonly indexLabel = input<string | undefined>(undefined);
  readonly valueLabel = input<string | undefined>(undefined);
  readonly centerLabel = input<string | undefined>(undefined);
  readonly centerValue = input<string | undefined>(undefined);
  readonly otherLabel = input<string>(OTHER_LABEL);
  /**
   * `donut` (the default) is a ring, its hole free for the total; `pie` is
   * wedges with no hole, and no centre text. A pie reads a share against the
   * whole best with two or three slices.
   */
  readonly shape = input<ChartDonutShape | undefined>(undefined);
  /**
   * `full` (the default) is a circle; `half` the top half, flat side down,
   * which fits a wide, short space. Slices keep their order and their share
   * of the sweep.
   */
  readonly angle = input<ChartDonutAngle | undefined>(undefined);

  protected readonly model = computed(() =>
    donutChartModel(
      {
        data: this.data(),
        index: this.index(),
        value: this.value(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        centerLabel: this.centerLabel(),
        centerValue: this.centerValue(),
        shape: this.shape(),
        angle: this.angle(),
        otherLabel: this.otherLabel(),
        palette: this.palette(),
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
