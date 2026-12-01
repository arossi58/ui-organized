import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  OTHER_LABEL,
  donutCategories,
  donutTable,
  legendItems as toLegendItems,
  showLegend,
  type ChartDatum,
  type DonutChartSpec,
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

  private readonly categories = computed(() =>
    donutCategories(this.data(), this.index(), this.value(), this.hidden(), this.otherLabel()),
  );
  protected readonly spec = computed<DonutChartSpec>(() => ({
    kind: "donut",
    data: this.data(),
    index: this.index(),
    value: this.value(),
    hidden: this.hidden(),
    height: this.height(),
    centerLabel: this.centerLabel(),
    centerValue: this.centerValue(),
    otherLabel: this.otherLabel(),
    valueFormat: this.valueFormat(),
    locale: this.locale(),
    tooltip: this.tooltip(),
  }));
  protected readonly table = computed(() =>
    donutTable(this.categories(), {
      indexLabel: this.indexLabel() ?? this.index(),
      valueLabel: this.valueLabel() ?? this.value(),
      valueFormat: this.valueFormat(),
      locale: this.locale(),
    }),
  );
  protected readonly legendItems = computed(() =>
    showLegend(this.legend(), this.categories().length)
      ? toLegendItems(this.categories(), "donut")
      : null,
  );
  protected readonly isEmpty = computed(() => this.data().length === 0);

  protected nextHidden(key: string): string[] | null {
    const hidden = this.hidden();
    if (hidden.includes(key)) return hidden.filter((k) => k !== key);
    return this.categories().filter((c) => !c.hidden).length > 1 ? [...hidden, key] : null;
  }
}
