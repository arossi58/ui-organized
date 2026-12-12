/**
 * What a treemap's and a sunburst's models share: the same table, the same
 * legend of top-level branches, and hiding them as a donut hides its slices.
 */
import { legendItems, showLegend } from "../legend.js";
import {
  HIERARCHY_SHARE_LABELS,
  hierarchyView,
  type HierarchyChartSpecBase,
} from "../renderers/hierarchy-parts.js";
import { hierarchyTable } from "../tables/hierarchy.js";
import type { ChartKind } from "../types.js";
import type { ChartModel } from "./model.js";

/** The props a treemap and a sunburst share, as the components name them. */
export interface HierarchyChartInput extends Omit<HierarchyChartSpecBase, "hidden"> {
  /** The table's first column header, naming the nodes. Default: `index`. */
  indexLabel?: string;
  /** The table's parent column header. Default "Parent". */
  parentLabel?: string;
  legend?: boolean | "auto";
}

/** The parent column's default header. */
export const PARENT_LABEL = "Parent";

/** A hierarchy chart's model, around the spec its kind's model has made. */
export function hierarchyChartModel<S extends HierarchyChartSpecBase & { kind: ChartKind }>(
  input: HierarchyChartInput,
  hidden: readonly string[],
  spec: S,
): ChartModel<S> {
  const view = hierarchyView(input, hidden);
  return {
    spec,
    height: input.height,
    table: hierarchyTable(view.items, {
      indexLabel: input.indexLabel ?? input.index,
      parentLabel: input.parentLabel ?? PARENT_LABEL,
      valueLabel: input.valueLabel ?? input.value,
      parentShareLabel: input.parentShareLabel ?? HIERARCHY_SHARE_LABELS.parent,
      totalShareLabel: input.totalShareLabel ?? HIERARCHY_SHARE_LABELS.total,
      valueFormat: input.valueFormat,
      locale: input.locale,
    }),
    // A legend of the top-level branches, keyed as tiles and arcs are drawn.
    legendItems: showLegend(input.legend ?? "auto", view.branches.length)
      ? legendItems(view.branches, spec.kind)
      : null,
    isEmpty: view.layout.hierarchy.nodes.length === 0,
    readouts: input.tooltip !== false && view.steps.length > 0,
    nextHidden(key) {
      if (hidden.includes(key)) return hidden.filter((k) => k !== key);
      if (!view.branches.some((b) => b.key === key)) return null;
      return view.branches.filter((b) => !b.hidden).length > 1 ? [...hidden, key] : null;
    },
  };
}
