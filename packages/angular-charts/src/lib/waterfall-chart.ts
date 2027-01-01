import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  waterfallChartModel,
  waterfallRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartOrientation,
  type ChartReference,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * How a starting value becomes a final one, a step at a time: a bar per change
 * from where the running total stood, and totals standing on 0. The legend
 * keys increases, decreases and totals, and hides any of them; the table lists
 * every step's change and the total after it. `<figure uioWaterfallChart …>`.
 */
@Component({
  selector: "figure[uioWaterfallChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioWaterfallChart extends UioSeriesChartBase {
  protected readonly kind = "waterfall" as const;
  protected readonly renderer = waterfallRenderer;
  /** One row per step, in order. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each step. */
  readonly index = input.required<string>();
  /** The field holding each step's change: positive up, negative down. */
  readonly value = input.required<string>();
  /**
   * The field that marks a total: a row where it is true draws a bar from 0
   * to the running total, such as a subtotal or the final result. A total
   * with a value of its own sets the running total to it, as an opening
   * balance does; without one it shows the sum so far.
   */
  readonly total = input<string | undefined>(undefined);
  readonly indexLabel = input<string | undefined>(undefined);
  /** The table's change column header. Default "Change". */
  readonly valueLabel = input<string | undefined>(undefined);
  /** What the legend and the readout call a step up. Default "Increase". */
  readonly increaseLabel = input<string | undefined>(undefined);
  /** What they call a step down. Default "Decrease". */
  readonly decreaseLabel = input<string | undefined>(undefined);
  /**
   * What they call a total, and the running total after each change, which
   * the readout and the table's last column give. Default "Total".
   */
  readonly totalLabel = input<string | undefined>(undefined);
  /** Each step's value past its bar's end: a change with its sign, a total as it is. Default true. */
  readonly valueLabels = input<boolean | undefined>(undefined);
  /**
   * `vertical` (the default) runs steps across with values up; `horizontal`
   * lists them down the plot, which keeps long step names readable.
   */
  readonly orientation = input<ChartOrientation | undefined>(undefined);
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  readonly yDomain = input<[number | undefined, number | undefined] | undefined>(undefined);
  readonly grid = input<boolean | undefined>(undefined);
  /**
   * Lines and bands to read the steps against: a target, a threshold. Each is
   * drawn with its label and listed under the table. On the value axis by
   * default; `axis: "index"` places one at a step instead.
   */
  readonly references = input<readonly ChartReference[] | undefined>(undefined);

  protected readonly model = computed(() =>
    waterfallChartModel(
      {
        data: this.data(),
        index: this.index(),
        value: this.value(),
        total: this.total(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        increaseLabel: this.increaseLabel(),
        decreaseLabel: this.decreaseLabel(),
        totalLabel: this.totalLabel(),
        valueLabels: this.valueLabels(),
        orientation: this.orientation(),
        indexFormat: this.indexFormat(),
        yDomain: this.yDomain(),
        grid: this.grid(),
        references: this.references(),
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
