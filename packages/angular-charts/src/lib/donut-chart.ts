import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  OTHER_LABEL,
  donutChartModel,
  donutRenderer,
  type ChartDatum,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * Parts of one whole, as slices of a ring. Past eight slices the smallest fold
 * into Other. `<figure uioDonutChart …>`.
 */
@Component({
  selector: "figure[uioDonutChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioDonutChart extends UioChartBase {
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
        otherLabel: this.otherLabel(),
        legend: this.legend(),
        valueFormat: this.valueFormat(),
        locale: this.locale(),
        tooltip: this.tooltip(),
        height: this.height(),
      },
      this.hidden(),
    ),
  );
}
