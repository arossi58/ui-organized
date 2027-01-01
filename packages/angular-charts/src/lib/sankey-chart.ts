import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import { sankeyChartModel, sankeyRenderer, type ChartDatum } from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * How much flows from each thing to the next: a bar per node, as tall as what
 * passes through it, and a band per flow, as wide as its value and tinted by
 * where it comes from. The table lists each flow: from, to and how much.
 * `<figure uioSankeyChart …>`.
 */
@Component({
  selector: "figure[uioSankeyChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioSankeyChart extends UioChartBase {
  protected readonly kind = "sankey" as const;
  protected readonly renderer = sankeyRenderer;
  /**
   * One row per flow: where it comes from, where it goes and how much. The
   * nodes are every name the rows mention. A row with no end, an amount of 0
   * or less, the same name at both ends, or that would close a loop is left
   * out of the plot and the table.
   */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming where each flow comes from. */
  readonly source = input.required<string>();
  /** The field naming where it goes. */
  readonly target = input.required<string>();
  /** The field holding how much flows. */
  readonly value = input.required<string>();
  /** The table's first column header. Default: `source`. */
  readonly sourceLabel = input<string | undefined>(undefined);
  /** The table's column naming where each flow goes. Default: `target`. */
  readonly targetLabel = input<string | undefined>(undefined);
  /** What the table and the readout call the value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** What a node's readout calls what flows into it. Default "In". */
  readonly inLabel = input<string | undefined>(undefined);
  /** What it calls what flows out of it. Default "Out". */
  readonly outLabel = input<string | undefined>(undefined);
  /**
   * The order nodes sit in, top to bottom, within each column, by name. Names
   * not listed follow, in the order the rows first name them. Default: the
   * layout orders each column so flows cross as little as it can.
   */
  readonly nodeOrder = input<readonly string[] | undefined>(undefined);

  protected readonly model = computed(() =>
    sankeyChartModel(
      {
        data: this.data(),
        source: this.source(),
        target: this.target(),
        value: this.value(),
        sourceLabel: this.sourceLabel(),
        targetLabel: this.targetLabel(),
        valueLabel: this.valueLabel(),
        inLabel: this.inLabel(),
        outLabel: this.outLabel(),
        nodeOrder: this.nodeOrder(),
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
