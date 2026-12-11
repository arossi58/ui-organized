/**
 * The waterfall chart's model: a ledger for a table, each step's change and
 * the running total after it, and a legend of the kinds of step it draws.
 */
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import { referenceFootnotes } from "../references.js";
import {
  stepValue,
  waterfallLayout,
  WATERFALL_COLORS,
  WATERFALL_LABELS,
  type WaterfallChartSpec,
} from "../renderers/waterfall.js";
import { toggleHidden, type ResolvedSeries } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartWaterfallKind } from "../types.js";
import type { ChartModel } from "./model.js";

export interface WaterfallChartInput extends Omit<WaterfallChartSpec, "kind" | "hidden" | "labels"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** The change column's header in the table view. Default `"Change"`. */
  valueLabel?: string;
  /** What the legend and the readout call a step up. Default `"Increase"`. */
  increaseLabel?: string;
  /** What they call a step down. Default `"Decrease"`. */
  decreaseLabel?: string;
  /** What they call a total, and the running total after each change. Default `"Total"`. */
  totalLabel?: string;
  legend?: boolean | "auto";
}

const KINDS: readonly ChartWaterfallKind[] = ["increase", "decrease", "total"];
const SLOTS = { increase: 1, decrease: 2, total: "other" } as const;

export function waterfallChartModel(
  input: WaterfallChartInput,
  hidden: readonly string[],
): ChartModel<WaterfallChartSpec> {
  const { data, index, value, total, valueFormat, indexFormat, locale } = input;
  const labels = {
    increase: input.increaseLabel ?? WATERFALL_LABELS.increase,
    decrease: input.decreaseLabel ?? WATERFALL_LABELS.decrease,
    total: input.totalLabel ?? WATERFALL_LABELS.total,
  };
  const { steps } = waterfallLayout(data, value, total);
  // The legend keys the kinds the data has, in a fixed order.
  const kinds: ResolvedSeries[] = KINDS.filter((k) => steps.some((s) => s.kind === k)).map(
    (key) => ({
      key,
      label: labels[key],
      color: SLOTS[key],
      colorVar: WATERFALL_COLORS[key],
      hidden: hidden.includes(key),
    }),
  );
  const type = inferIndexType(data, index);
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? index,
    columns: [
      { key: "change", label: input.valueLabel ?? "Change" },
      { key: "total", label: labels.total },
    ],
    // Every step, whatever the legend hides: the table is the whole ledger.
    rows: steps.map((step, i) => ({
      key: `${i}`,
      header: formatIndex(data[i]![index], type, indexFormat, locale),
      cells: [
        step.kind === "total" ? "–" : stepValue(step, valueFormat, locale),
        formatValue(step.end, valueFormat, locale),
      ],
    })),
    footnotes: referenceFootnotes(input.references, {
      type: "category",
      valueFormat,
      indexFormat,
      locale,
    }),
  };
  return {
    spec: {
      kind: "waterfall",
      data,
      index,
      value,
      total,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      orientation: input.orientation,
      yDomain: input.yDomain,
      grid: input.grid,
      references: input.references,
      valueLabels: input.valueLabels,
      labels,
    },
    height: input.height,
    table,
    legendItems: showLegend(input.legend ?? "auto", kinds.length)
      ? legendItems(kinds, "waterfall")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(kinds, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
