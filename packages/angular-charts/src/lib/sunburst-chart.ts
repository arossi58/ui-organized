import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import { sunburstChartModel, sunburstRenderer, type ChartDatum } from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Parts of a whole, and the parts of those, as rings of arcs whose sweeps are
 * their values, the top level innermost. Each arc takes its top-level
 * branch's colour; the legend hides a branch. `<figure uioSunburstChart …>`.
 */
@Component({
  selector: "figure[uioSunburstChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioSunburstChart extends UioSeriesChartBase {
  protected readonly kind = "sunburst" as const;
  protected readonly renderer = sunburstRenderer;
  /**
   * One row per node, flat: a parent and its children are rows alike, each
   * naming its parent in the `parent` field. A row with no parent is a
   * top-level branch; a single one with children is the whole, and its
   * children are the branches.
   */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each node. Names are unique across the whole hierarchy. */
  readonly index = input.required<string>();
  /** The field holding each node's parent's name. Default `"parent"`. */
  readonly parent = input<string | undefined>(undefined);
  /** The field holding each leaf's size. A parent without one is the sum of its children. */
  readonly value = input.required<string>();
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** The table's parent column header. Default "Parent". */
  readonly parentLabel = input<string | undefined>(undefined);
  /** What the table and the readout call the value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** What they call a node's share of its parent's value. Default "Share of parent". */
  readonly parentShareLabel = input<string | undefined>(undefined);
  /** What they call a node's share of the whole. Default "Share of total". */
  readonly totalShareLabel = input<string | undefined>(undefined);
  /** Each arc's name inside it, along or across its ring, where it fits whole. Default true. */
  readonly labels = input<boolean | undefined>(undefined);

  protected readonly model = computed(() =>
    sunburstChartModel(
      {
        data: this.data(),
        index: this.index(),
        parent: this.parent(),
        value: this.value(),
        indexLabel: this.indexLabel(),
        parentLabel: this.parentLabel(),
        valueLabel: this.valueLabel(),
        parentShareLabel: this.parentShareLabel(),
        totalShareLabel: this.totalShareLabel(),
        labels: this.labels(),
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
