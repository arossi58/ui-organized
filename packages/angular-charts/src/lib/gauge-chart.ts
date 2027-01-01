import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  gaugeChartModel,
  gaugeRenderer,
  type ChartDatum,
  type ChartGaugeShape,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * A value against its maximum, as a ring filling its track. `shape="arc"`
 * reads one value on a dial, with the value in the middle; `shape="ring"`
 * draws up to four concentric rings, each filling toward its own goal.
 * Hovering a ring, or its track, reads its value, its maximum and its share.
 * `<figure uioGaugeChart …>`.
 */
@Component({
  selector: "figure[uioGaugeChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioGaugeChart extends UioSeriesChartBase {
  protected readonly kind = "gauge" as const;
  protected readonly renderer = gaugeRenderer;
  /** One row per ring, the first outermost: a value against its maximum. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each ring. */
  readonly index = input.required<string>();
  /** The field holding each ring's value. */
  readonly value = input.required<string>();
  /**
   * Each ring's maximum, the value its track's end stands for: a number for
   * every ring, or the field holding each ring's own, such as a goal.
   * Default, and wherever a row has none: 100.
   */
  readonly max = input<number | string | undefined>(undefined);
  /**
   * `arc` (the default): three quarters of a turn, open at the foot, as a
   * dial reads one value. `ring`: a whole turn, for concentric rings each
   * filling toward its own goal.
   */
  readonly shape = input<ChartGaugeShape | undefined>(undefined);
  /**
   * Text in the middle: a short label, and the figure it names. Default, for
   * a single ring: its value and its name; with several, none.
   */
  readonly centerLabel = input<string | undefined>(undefined);
  readonly centerValue = input<string | undefined>(undefined);
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** The value column's header, and its name in the readout. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** The maximum column's header. Default "Max". */
  readonly maxLabel = input<string | undefined>(undefined);
  /** The share column's header. Default "Share". */
  readonly shareLabel = input<string | undefined>(undefined);

  protected readonly model = computed(() =>
    gaugeChartModel(
      {
        data: this.data(),
        index: this.index(),
        value: this.value(),
        max: this.max(),
        shape: this.shape(),
        centerLabel: this.centerLabel(),
        centerValue: this.centerValue(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        maxLabel: this.maxLabel(),
        shareLabel: this.shareLabel(),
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
