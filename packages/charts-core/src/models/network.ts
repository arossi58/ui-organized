/**
 * The network chart's model: one table of its nodes, each with its group,
 * how many links it has and what it links to, and a legend of its groups,
 * each of which can be hidden.
 *
 * One table, not two: the frame has one table view, and a link is a fact
 * about both its ends, so each node's row lists its links, by the node at
 * the other end (with the link's value, when there is one). A link shows
 * under both its ends, and the table still holds every link.
 */
import { formatValue } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import { networkFields, type NetworkChartSpec } from "../renderers/network.js";
import { toggleHidden } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface NetworkChartInput extends Omit<NetworkChartSpec, "kind" | "hidden" | "labels"> {
  /** What the readout and the table call a node's link count. Default `"Links"`. */
  linksLabel?: string;
  /** What the table calls the nodes at the other end of its links. Default `"Linked to"`. */
  linkedToLabel?: string;
  legend?: boolean | "auto";
}

export function networkChartModel(
  input: NetworkChartInput,
  hidden: readonly string[],
): ChartModel<NetworkChartSpec> {
  const labels = {
    links: input.linksLabel ?? "Links",
    linkedTo: input.linkedToLabel ?? "Linked to",
  };
  const spec: NetworkChartSpec = {
    kind: "network",
    data: input.data,
    links: input.links,
    index: input.index,
    group: input.group,
    source: input.source,
    target: input.target,
    value: input.value,
    hidden,
    groupLabel: input.groupLabel,
    valueLabel: input.valueLabel,
    indexLabel: input.indexLabel,
    height: input.height,
    valueFormat: input.valueFormat,
    locale: input.locale,
    tooltip: input.tooltip,
    labels,
  };
  const fields = networkFields(spec);
  const { layout, groups, groupOf, neighbours, shown } = fields;
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? input.index,
    columns: [
      ...(input.group === undefined
        ? []
        : [{ key: "group", label: input.groupLabel ?? input.group }]),
      { key: "links", label: labels.links },
      // Each neighbour is followed by the link's value, so the header names it.
      {
        key: "linkedTo",
        label:
          input.value === undefined
            ? labels.linkedTo
            : `${labels.linkedTo} (${input.valueLabel ?? input.value})`,
      },
    ],
    rows: shown.map((i) => {
      const node = layout.nodes[i]!;
      const linked = neighbours(i);
      return {
        key: `${node.row}`,
        header: node.id,
        cells: [
          ...(input.group === undefined ? [] : [groupOf(i).label]),
          formatValue(node.degree, undefined, input.locale),
          linked.length ? linked.join(", ") : "–",
        ],
      };
    }),
  };
  return {
    spec,
    height: input.height,
    table,
    legendItems: showLegend(input.legend ?? "auto", groups.length)
      ? legendItems(groups, "network")
      : null,
    isEmpty: layout.nodes.length === 0,
    readouts: input.tooltip !== false && layout.nodes.length > 0,
    nextHidden(key) {
      const next = toggleHidden(groups, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
