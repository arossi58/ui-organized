import { Component, Directive, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  chartTable,
  legendItems as toLegendItems,
  resolveSeries,
  showLegend,
  toggleHidden,
  type ChartBarLayout,
  type ChartCurve,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartOrientation,
  type ChartSeries,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * Line, area and bar share everything but the marks; React's XYChart is the twin.
 * Exported from this module only because the docs' source parser reads inputs
 * off exported classes (`parseAngularMembers`); public-api.ts leaves it out.
 */
@Directive()
export abstract class UioXYChart extends UioChartBase {
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field each row is placed by: a category, a number or a `Date`. */
  readonly index = input.required<string>();
  readonly indexLabel = input<string | undefined>(undefined);
  /** The series to plot, in colour and legend order. */
  readonly series = input.required<readonly ChartSeries[]>();
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);
  readonly yDomain = input<[number | undefined, number | undefined] | undefined>(undefined);
  readonly grid = input<boolean | undefined>(undefined);

  protected abstract readonly marks: () => Pick<XYChartSpec, "curve" | "layout" | "orientation">;

  private readonly resolved = computed(() => resolveSeries(this.series(), this.hidden()));
  protected readonly spec = computed<XYChartSpec>(() => ({
    kind: this.kind as XYChartSpec["kind"],
    data: this.data(),
    index: this.index(),
    series: this.series(),
    hidden: this.hidden(),
    height: this.height(),
    indexFormat: this.indexFormat(),
    valueFormat: this.valueFormat(),
    locale: this.locale(),
    tooltip: this.tooltip(),
    yDomain: this.yDomain(),
    grid: this.grid(),
    ...this.marks(),
  }));
  protected readonly table = computed(() =>
    chartTable(this.data(), this.index(), this.resolved(), {
      indexLabel: this.indexLabel() ?? this.index(),
      valueFormat: this.valueFormat(),
      indexFormat: this.indexFormat(),
      locale: this.locale(),
    }),
  );
  protected readonly legendItems = computed(() =>
    showLegend(this.legend(), this.series().length)
      ? toLegendItems(this.resolved(), this.kind)
      : null,
  );
  protected readonly isEmpty = computed(() => this.data().length === 0);

  protected nextHidden(key: string): string[] {
    return toggleHidden(this.series(), this.hidden(), key);
  }
}

/**
 * Values over an ordered index: one 2px line per series, with a crosshair that
 * reads every series at once. `<figure uioLineChart …>`.
 */
@Component({
  selector: "figure[uioLineChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioLineChart extends UioXYChart {
  protected readonly kind = "line" as const;
  readonly curve = input<ChartCurve | undefined>(undefined);
  protected readonly marks = () => ({ curve: this.curve() });
}

/** A line chart with a light wash under each line; the washes overlap rather than stack. `<figure uioAreaChart …>`. */
@Component({
  selector: "figure[uioAreaChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioAreaChart extends UioXYChart {
  protected readonly kind = "area" as const;
  readonly curve = input<ChartCurve | undefined>(undefined);
  protected readonly marks = () => ({ curve: this.curve() });
}

/** Amounts compared across categories, grouped or stacked, vertical or horizontal. `<figure uioBarChart …>`. */
@Component({
  selector: "figure[uioBarChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioBarChart extends UioXYChart {
  protected readonly kind = "bar" as const;
  readonly layout = input<ChartBarLayout | undefined>(undefined);
  readonly orientation = input<ChartOrientation | undefined>(undefined);
  protected readonly marks = () => ({ layout: this.layout(), orientation: this.orientation() });
}
