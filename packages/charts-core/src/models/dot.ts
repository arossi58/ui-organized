/** The dot chart's model: a bar chart's table and legend, keyed with dots. */
import { legendItems, showLegend } from "../legend.js";
import type { DotChartSpec } from "../renderers/dot.js";
import { resolveSeries, toggleHidden } from "../series.js";
import { chartTable } from "../table.js";
import type { ChartModel } from "./model.js";

export interface DotChartInput extends Omit<DotChartSpec, "kind" | "hidden"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

export function dotChartModel(
  input: DotChartInput,
  hidden: readonly string[],
): ChartModel<DotChartSpec> {
  const { data, index, series, valueFormat, indexFormat, locale } = input;
  const resolved = resolveSeries(series, hidden);
  return {
    spec: {
      kind: "dot",
      data,
      index,
      series,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      variant: input.variant,
      orientation: input.orientation,
      yDomain: input.yDomain,
      grid: input.grid,
      references: input.references,
    },
    height: input.height,
    table: chartTable(data, index, resolved, {
      indexLabel: input.indexLabel ?? index,
      valueFormat,
      indexFormat,
      locale,
      references: input.references,
    }),
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(resolved, "dot")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
