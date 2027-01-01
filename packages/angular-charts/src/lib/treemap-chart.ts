import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import { treemapChartModel, treemapRenderer, type ChartDatum } from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Parts of a whole, and the parts of those, as tiles whose areas are their
 * values. Each tile takes its top-level branch's colour, so a branch reads as
 * one colour made of parts; the legend hides a branch. `<figure uioTreemapChart …>`.
 */
@Component({
  selector: "figure[uioTreemapChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioTreemapChart extends UioSeriesChartBase {
  protected readonly kind = "treemap" as const;
  protected readonly renderer = treemapRenderer;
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
  /** Each tile's name and value inside it, where they fit whole. Default true. */
  readonly labels = input<boolean | undefined>(undefined);
  /**
   * A strip across the top of each parent's area with its name, its tiles
   * below, so groups under the top level read too. Off by default, when the
   * branches' colours alone group the tiles.
   */
  readonly nested = input<boolean | undefined>(undefined);

  protected readonly model = computed(() =>
    treemapChartModel(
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
        nested: this.nested(),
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
