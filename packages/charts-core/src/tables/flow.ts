/**
 * The table of a chart whose rows are flows, such as a Sankey: one row per
 * flow, headed by where it comes from, with where it goes and how much.
 *
 * A flow chart's rows are its links, so the table is the data as given, in
 * its order: the order the keyboard steps through the flows.
 */
import { formatValue } from "../format.js";
import type { ChartTableModel } from "../table.js";
import type { ChartValueFormat } from "../types.js";

/** One flow, as the table writes it. */
export interface FlowTableRow {
  source: string;
  target: string;
  value: number | null;
}

export interface FlowTableOptions {
  /** The first column's header, naming where each flow comes from. */
  sourceLabel: string;
  /** The column naming where it goes. */
  targetLabel: string;
  /** The column holding how much. */
  valueLabel: string;
  valueFormat?: ChartValueFormat;
  locale?: string;
}

export function flowTable(
  flows: readonly FlowTableRow[],
  { sourceLabel, targetLabel, valueLabel, valueFormat, locale }: FlowTableOptions,
): ChartTableModel {
  return {
    indexLabel: sourceLabel,
    columns: [
      { key: "target", label: targetLabel },
      { key: "value", label: valueLabel },
    ],
    rows: flows.map((flow, i) => ({
      key: `${i}`,
      header: flow.source,
      cells: [flow.target, formatValue(flow.value, valueFormat, locale)],
    })),
  };
}
