import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  candlestickChartModel,
  candlestickRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartReference,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioZoomChartBase } from "./chart-base.js";

/**
 * How a price moved in each period: a candle per row, its body from the open
 * to the close and its wick from the low to the high, hollow when it rose and
 * filled when it fell. The legend keys the two kinds and hides either; the
 * table lists every period's four values. `<figure uioCandlestickChart …>`.
 */
@Component({
  selector: "figure[uioCandlestickChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioCandlestickChart extends UioZoomChartBase {
  protected readonly kind = "candlestick" as const;
  protected readonly renderer = candlestickRenderer;
  /** One row per period (a day, a week), in order. A row missing any of its four values has no candle. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each period. */
  readonly index = input.required<string>();
  /** The field holding each period's first value. Default "open". */
  readonly open = input<string | undefined>(undefined);
  /** The field holding its highest. Default "high". */
  readonly high = input<string | undefined>(undefined);
  /** The field holding its lowest. Default "low". */
  readonly low = input<string | undefined>(undefined);
  /** The field holding its last. Default "close". */
  readonly close = input<string | undefined>(undefined);
  readonly indexLabel = input<string | undefined>(undefined);
  /** What the table and the readout call a period's first value. Default "Open". */
  readonly openLabel = input<string | undefined>(undefined);
  /** What they call its highest. Default "High". */
  readonly highLabel = input<string | undefined>(undefined);
  /** What they call its lowest. Default "Low". */
  readonly lowLabel = input<string | undefined>(undefined);
  /** What they call its last. Default "Close". */
  readonly closeLabel = input<string | undefined>(undefined);
  /** What the legend and the readout call a candle that closed at or above its open. Default "Up". */
  readonly upLabel = input<string | undefined>(undefined);
  /** What they call one that closed below. Default "Down". */
  readonly downLabel = input<string | undefined>(undefined);
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  /** Fix either end of the value axis. The axis starts where the prices do, not at 0. */
  readonly yDomain = input<[number | undefined, number | undefined] | undefined>(undefined);
  readonly grid = input<boolean | undefined>(undefined);
  /**
   * Lines and bands to read the prices against: a target, a range. Each is
   * drawn with its label and listed under the table. On the value axis by
   * default; `axis: "index"` places one at a period instead.
   */
  readonly references = input<readonly ChartReference[] | undefined>(undefined);
  /**
   * Link this chart's cursor to every chart on the page with the same id:
   * hovering or stepping one reads out the same index value on the others, by
   * value, so small multiples can be read across. A chart without that value
   * shows nothing. Pinning and the spoken readout stay with the chart driven.
   */
  readonly syncId = input<string | undefined>(undefined);

  protected readonly model = computed(() =>
    candlestickChartModel(
      {
        data: this.data(),
        index: this.index(),
        open: this.open(),
        high: this.high(),
        low: this.low(),
        close: this.close(),
        indexLabel: this.indexLabel(),
        openLabel: this.openLabel(),
        highLabel: this.highLabel(),
        lowLabel: this.lowLabel(),
        closeLabel: this.closeLabel(),
        upLabel: this.upLabel(),
        downLabel: this.downLabel(),
        indexFormat: this.indexFormat(),
        yDomain: this.yDomain(),
        grid: this.grid(),
        references: this.references(),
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
