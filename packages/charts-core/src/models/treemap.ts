/**
 * The treemap's model: the hierarchy table, and a legend of the top-level
 * branches that hides them.
 */
import type { TreemapChartSpec } from "../renderers/treemap.js";
import { hierarchyChartModel, type HierarchyChartInput } from "./hierarchy.js";
import type { ChartModel } from "./model.js";

export interface TreemapChartInput extends HierarchyChartInput {
  /** A strip across each parent's top with its name. Off by default. */
  nested?: boolean;
}

export function treemapChartModel(
  input: TreemapChartInput,
  hidden: readonly string[],
): ChartModel<TreemapChartSpec> {
  return hierarchyChartModel(input, hidden, {
    kind: "treemap",
    data: input.data,
    index: input.index,
    parent: input.parent,
    value: input.value,
    hidden,
    valueLabel: input.valueLabel,
    parentShareLabel: input.parentShareLabel,
    totalShareLabel: input.totalShareLabel,
    labels: input.labels,
    nested: input.nested,
    height: input.height,
    valueFormat: input.valueFormat,
    locale: input.locale,
    tooltip: input.tooltip,
  });
}
