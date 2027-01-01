import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  funnelChartModel,
  funnelRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartOrientation,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * How many reach each stage of a process: a bar per stage centred on one line,
 * so the whole narrows like a funnel, with a band to the next stage and the
 * share of the stage before written in it. The table lists each stage's value,
 * its share of the stage before and its share of the first.
 * `<figure uioFunnelChart …>`.
 */
@Component({
  selector: "figure[uioFunnelChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioFunnelChart extends UioChartBase {
  protected readonly kind = "funnel" as const;
  protected readonly renderer = funnelRenderer;
  /** One row per stage, in order: the first is where everyone starts. */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each stage. */
  readonly index = input.required<string>();
  /** The field holding how many reached each stage. */
  readonly value = input.required<string>();
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** What the table and the readout call the value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** What they call the share of the stage before that reached a stage. Default "Conversion". */
  readonly conversionLabel = input<string | undefined>(undefined);
  /** What they call the share of the first stage that reached it. Default "Overall". */
  readonly overallLabel = input<string | undefined>(undefined);
  /** Each stage's value past its bar's end. Default true. */
  readonly valueLabels = input<boolean | undefined>(undefined);
  /** The share of the stage before, in the band between each pair of stages. Default true. */
  readonly conversionLabels = input<boolean | undefined>(undefined);
  /**
   * `horizontal` (the default) lists the stages down the plot, each bar
   * centred, so the whole narrows like a funnel; `vertical` runs them across.
   */
  readonly orientation = input<ChartOrientation | undefined>(undefined);
  /** How stage names are written on the axis, in the table and in the readout. */
  readonly indexFormat = input<ChartIndexFormat | undefined>(undefined);

  protected readonly model = computed(() =>
    funnelChartModel(
      {
        data: this.data(),
        index: this.index(),
        value: this.value(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        conversionLabel: this.conversionLabel(),
        overallLabel: this.overallLabel(),
        valueLabels: this.valueLabels(),
        conversionLabels: this.conversionLabels(),
        orientation: this.orientation(),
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
