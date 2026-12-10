/** The model line, area and bar charts share. */
import { legendItems, showLegend } from "../legend.js";
import type { XYChartSpec } from "../renderers/xy.js";
import { resolveSeries, toggleHidden } from "../series.js";
import { chartTable } from "../table.js";
import type { ChartModel } from "./model.js";

export interface XYChartInput extends Omit<XYChartSpec, "hidden"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

export function xyChartModel(
  input: XYChartInput,
  hidden: readonly string[],
): ChartModel<XYChartSpec> {
  const { kind, data, index, series, valueFormat, indexFormat, locale } = input;
  const resolved = resolveSeries(series, hidden);
  return {
    spec: {
      kind,
      data,
      index,
      series,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      curve: input.curve,
      layout: input.layout,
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
      ? legendItems(resolved, kind)
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
