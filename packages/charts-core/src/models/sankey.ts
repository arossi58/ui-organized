/**
 * The Sankey chart's model: a table of the flows it draws, in the data's
 * order, and a legend of its nodes, shown only when asked for: each node is
 * named on the plot, beside its bar.
 */
import { legendItems } from "../legend.js";
import { SANKEY_LABELS, sankeyLayout, type SankeyChartSpec } from "../renderers/sankey.js";
import { flowTable } from "../tables/flow.js";
import type { ChartModel } from "./model.js";

export interface SankeyChartInput extends Omit<SankeyChartSpec, "kind" | "labels"> {
  /** The table's first column header, naming where each flow comes from. Default: `source`. */
  sourceLabel?: string;
  /** The table's column naming where each flow goes. Default: `target`. */
  targetLabel?: string;
  /** What a node's readout calls what flows into it. Default `"In"`. */
  inLabel?: string;
  /** What it calls what flows out. Default `"Out"`. */
  outLabel?: string;
  legend?: boolean | "auto";
}

export function sankeyChartModel(
  input: SankeyChartInput,
  hidden: readonly string[],
): ChartModel<SankeyChartSpec> {
  void hidden;
  const { data, source, target, value, valueFormat, locale } = input;
  const valueLabel = input.valueLabel ?? value;
  const { nodes, flows } = sankeyLayout(data, source, target, value);
  const table = flowTable(flows, {
    sourceLabel: input.sourceLabel ?? source,
    targetLabel: input.targetLabel ?? target,
    valueLabel,
    valueFormat,
    locale,
  });
  return {
    spec: {
      kind: "sankey",
      data,
      source,
      target,
      value,
      valueLabel,
      nodeOrder: input.nodeOrder,
      height: input.height,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      labels: {
        in: input.inLabel ?? SANKEY_LABELS.in,
        out: input.outLabel ?? SANKEY_LABELS.out,
      },
    },
    height: input.height,
    table,
    // Each node is named beside its bar, so a legend only restates the plot:
    // there is one only when asked for, and nothing in it can be hidden, since
    // a flow needs both its ends.
    legendItems:
      input.legend === true && nodes.length > 0
        ? legendItems(
            nodes.map((n) => ({
              key: n.name,
              label: n.name,
              value: n.in + n.out,
              color: n.color,
              colorVar: n.colorVar,
              hidden: false,
            })),
            "sankey",
          ).map((item) => ({ ...item, locked: true }))
        : null,
    isEmpty: flows.length === 0,
    readouts: input.tooltip !== false && flows.length > 0,
    nextHidden: () => null,
  };
}
