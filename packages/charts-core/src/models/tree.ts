/**
 * The tree chart's model: a table of its nodes, depth first, each with its
 * parent, its level and its value, and a legend of its one series, shown only
 * when asked for.
 */
import { formatValue } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import { TREE_COLOR, TREE_LABELS, treeHierarchy, type TreeChartSpec } from "../renderers/tree.js";
import type { ResolvedSeries } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface TreeChartInput extends Omit<TreeChartSpec, "kind" | "labels"> {
  /** The table's first column header, naming the nodes. Default: `index`. */
  indexLabel?: string;
  /** What the readout and the table call a node's parent. Default `"Parent"`. */
  parentLabel?: string;
  /** What they call how deep it is, 1 for a root. Default `"Level"`. */
  levelLabel?: string;
  legend?: boolean | "auto";
}

export function treeChartModel(
  input: TreeChartInput,
  hidden: readonly string[],
): ChartModel<TreeChartSpec> {
  void hidden;
  const { data, index, value, valueFormat, locale } = input;
  const labels = {
    parent: input.parentLabel ?? TREE_LABELS.parent,
    level: input.levelLabel ?? TREE_LABELS.level,
  };
  const valueLabel = value === undefined ? undefined : (input.valueLabel ?? value);
  const h = treeHierarchy(input);
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? index,
    columns: [
      { key: "parent", label: labels.parent },
      { key: "level", label: labels.level },
      ...(valueLabel === undefined ? [] : [{ key: "value", label: valueLabel }]),
    ],
    rows: h.nodes.map((node, i) => ({
      key: `${i}`,
      header: node.name,
      cells: [
        node.parent?.name ?? "–",
        formatValue(node.depth + 1, undefined, locale),
        ...(valueLabel === undefined ? [] : [formatValue(node.value, valueFormat, locale)]),
      ],
    })),
  };
  const nodes: ResolvedSeries = {
    key: index,
    label: input.indexLabel ?? index,
    color: 1,
    colorVar: TREE_COLOR,
    hidden: false,
  };
  return {
    spec: {
      kind: "tree",
      data,
      index,
      parent: input.parent,
      value,
      valueLabel,
      orientation: input.orientation,
      height: input.height,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      labels,
    },
    height: input.height,
    table,
    // One series, its nodes named on the plot: a legend only when asked for.
    legendItems: showLegend(input.legend ?? "auto", 1)
      ? legendItems([nodes], "tree", input.orientation === "vertical" ? "rect" : "point")
      : null,
    isEmpty: h.nodes.length === 0,
    readouts: input.tooltip !== false && h.nodes.length > 0,
    // Hiding the one series would leave nothing.
    nextHidden: () => null,
  };
}
