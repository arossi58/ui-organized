/**
 * The sunburst's model: the hierarchy table, and a legend of the top-level
 * branches that hides them, as the treemap's.
 */
import type { SunburstChartSpec } from "../renderers/sunburst.js";
import { hierarchyChartModel, type HierarchyChartInput } from "./hierarchy.js";
import type { ChartModel } from "./model.js";

export type SunburstChartInput = HierarchyChartInput;

export function sunburstChartModel(
  input: SunburstChartInput,
  hidden: readonly string[],
): ChartModel<SunburstChartSpec> {
  return hierarchyChartModel(input, hidden, {
    kind: "sunburst",
    data: input.data,
    index: input.index,
    parent: input.parent,
    value: input.value,
    hidden,
    valueLabel: input.valueLabel,
    parentShareLabel: input.parentShareLabel,
    totalShareLabel: input.totalShareLabel,
    labels: input.labels,
    height: input.height,
    valueFormat: input.valueFormat,
    locale: input.locale,
    tooltip: input.tooltip,
  });
}
