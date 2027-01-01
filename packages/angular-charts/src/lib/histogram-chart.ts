import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  histogramChartModel,
  histogramRenderer,
  type ChartDatum,
  type ChartHistogramBins,
  type ChartHistogramVariant,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * How one measure's values are spread: counted into bins that touch, a bar
 * each (`histogram`), smoothed into a curve (`density`), or stepped up to 100%
 * (`ecdf`). `group` compares two to four distributions, stacked as bars and
 * overlapping as curves. The pointer and the keyboard read one bin at a time.
 * `<figure uioHistogramChart …>`.
 */
@Component({
  selector: "figure[uioHistogramChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioHistogramChart extends UioSeriesChartBase {
  protected readonly kind = "histogram" as const;
  protected readonly renderer = histogramRenderer;
  /** One row per value: an order, a response time, a score. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field holding each row's value: a number. `valueFormat` writes it. */
  readonly value = input.required<string>();
  /**
   * How the values are spread. `histogram` (the default) counts them into
   * bins, a bar each; `density` draws a smoothed curve of their shape;
   * `ecdf` steps up to 100%, the share of values at or below each one, for
   * reading medians and percentiles.
   */
  readonly variant = input<ChartHistogramVariant | undefined>(undefined);
  /**
   * The field sorting values into groups, two to four of them, each its own
   * colour and legend entry, in the order they first appear. Bars stack;
   * curves and steps overlap.
   */
  readonly group = input<string | undefined>(undefined);
  /** The value's name: across the bottom, and over the table's first column. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /**
   * What is measured up the plot, and the series' name with no `group`.
   * Default "Count", "Density" or "Share at or below", by variant.
   */
  readonly measureLabel = input<string | undefined>(undefined);
  /**
   * The bins: about this many, at round edges, or `{ width }`, bins of exactly
   * that width. The table's rows and the keyboard's steps in every variant.
   * Default: Freedman–Diaconis, never fewer than Sturges' count.
   */
  readonly bins = input<ChartHistogramBins | undefined>(undefined);
  /** The density's kernel width, in the value's units. Default: Silverman's rule, per group. */
  readonly bandwidth = input<number | undefined>(undefined);
  /** Gridlines across the measure's axis. Default true. */
  readonly grid = input<boolean | undefined>(undefined);

  protected readonly model = computed(() =>
    histogramChartModel(
      {
        data: this.data(),
        value: this.value(),
        variant: this.variant(),
        group: this.group(),
        valueLabel: this.valueLabel(),
        measureLabel: this.measureLabel(),
        bins: this.bins(),
        bandwidth: this.bandwidth(),
        grid: this.grid(),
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
