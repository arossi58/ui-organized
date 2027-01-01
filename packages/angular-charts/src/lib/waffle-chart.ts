import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  OTHER_LABEL,
  waffleChartModel,
  waffleRenderer,
  type ChartDatum,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Parts of one whole as a 10 × 10 grid of squares, each a hundredth of it,
 * shares rounded to whole squares so they always add up to 100. `total`
 * makes the grid a fixed whole, for one share against the rest. Past eight
 * parts the smallest fold into Other. `<figure uioWaffleChart …>`.
 */
@Component({
  selector: "figure[uioWaffleChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioWaffleChart extends UioSeriesChartBase {
  protected readonly kind = "waffle" as const;
  protected readonly renderer = waffleRenderer;
  /** One row per part. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each part. */
  readonly index = input.required<string>();
  /** The field holding each part's size. */
  readonly value = input.required<string>();
  /**
   * What the whole grid of 100 squares stands for. Default: the parts' sum.
   * Above it, the squares past the parts are left unfilled, for one share
   * against its whole: 73 of 100 members renewed. A total below the sum is
   * ignored.
   */
  readonly total = input<number | undefined>(undefined);
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** The table's value column header. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** The table's share column header. Default "Share". */
  readonly shareLabel = input<string | undefined>(undefined);
  /** The part that collects everything past the seventh, when there are more than eight. */
  readonly otherLabel = input<string>(OTHER_LABEL);

  protected readonly model = computed(() =>
    waffleChartModel(
      {
        data: this.data(),
        index: this.index(),
        value: this.value(),
        total: this.total(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        shareLabel: this.shareLabel(),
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
