import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  distributionChartModel,
  distributionRenderer,
  type ChartDatum,
  type ChartDistributionVariant,
  type ChartIndexFormat,
  type DistributionLabels,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * How one measure's values spread within each group: a box plot per group by
 * default, or a violin, a ridge or a swarm of dots. The table lists each
 * group's count, its five numbers and how many values lie past the whiskers.
 * `<figure uioDistributionChart …>`.
 */
@Component({
  selector: "figure[uioDistributionChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioDistributionChart extends UioChartBase {
  protected readonly kind = "distribution" as const;
  protected readonly renderer = distributionRenderer;
  /** One row per value: its group in `index` and the value itself in `value`. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each value's group. Groups are drawn in the order they first appear. */
  readonly index = input.required<string>();
  /** The field holding the values: numbers. */
  readonly value = input.required<string>();
  /**
   * How each group is drawn. `box` (the default) draws its quartiles, median,
   * whiskers and outliers; `violin` its smoothed shape, with the quartiles and
   * median inside; `ridgeline` that shape as a ridge in a row per group;
   * `beeswarm` a dot per value.
   */
  readonly variant = input<ChartDistributionVariant | undefined>(undefined);
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** What a beeswarm dot's readout calls its value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /**
   * Names for the summary's columns in the table and the readout: `count`,
   * `min`, `q1`, `median`, `q3`, `max` and `outliers`. Each defaults to its
   * English name ("Count", "Min", "Q1"…).
   */
  readonly summaryLabels = input<Partial<DistributionLabels> | undefined>(undefined);
  /** How group names are written on the axis, in the table and in the readout. */
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);

  protected readonly model = computed(() =>
    distributionChartModel(
      {
        data: this.data(),
        index: this.index(),
        value: this.value(),
        variant: this.variant(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        summaryLabels: this.summaryLabels(),
        indexFormat: this.indexFormat(),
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
