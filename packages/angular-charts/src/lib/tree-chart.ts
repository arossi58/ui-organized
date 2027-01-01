import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  treeChartModel,
  treeRenderer,
  type ChartDatum,
  type TreeOrientation,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * How things nest: each node joined to its parent, a level per column, or
 * per row as an org chart. The table lists each node depth first, with its
 * parent, its level and its value. `<figure uioTreeChart …>`.
 */
@Component({
  selector: "figure[uioTreeChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioTreeChart extends UioChartBase {
  protected readonly kind = "tree" as const;
  protected readonly renderer = treeRenderer;
  /**
   * One row per node, naming its parent. A row with no parent is a root;
   * more than one makes a forest. A row with no name, a name already taken,
   * a parent no row names, or a parent that loops back to it is left out of
   * the plot and the table, with the rows below it.
   */
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field naming each node. Names are unique. */
  readonly index = input.required<string>();
  /** The field naming each node's parent. Default `"parent"`. */
  readonly parent = input<string | undefined>(undefined);
  /** A numeric field, for the readout and the table. A parent without one sums its children's. */
  readonly value = input<string | undefined>(undefined);
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** What the readout and the table call a node's parent. Default "Parent". */
  readonly parentLabel = input<string | undefined>(undefined);
  /** What they call how deep a node is, 1 for a root. Default "Level". */
  readonly levelLabel = input<string | undefined>(undefined);
  /** What they call the value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** `horizontal` (the default) runs the levels left to right; `vertical` is an org chart. */
  readonly orientation = input<TreeOrientation | undefined>(undefined);

  protected readonly model = computed(() =>
    treeChartModel(
      {
        data: this.data(),
        index: this.index(),
        parent: this.parent(),
        value: this.value(),
        indexLabel: this.indexLabel(),
        parentLabel: this.parentLabel(),
        levelLabel: this.levelLabel(),
        valueLabel: this.valueLabel(),
        orientation: this.orientation(),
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
