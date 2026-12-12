/** The radial chart's model: a bar or line chart's table and legend, a row per spoke. */
import { legendItems, showLegend } from "../legend.js";
import type { RadialChartSpec } from "../renderers/radial.js";
import { resolveSeries, toggleHidden } from "../series.js";
import { chartTable } from "../table.js";
import type { ChartModel } from "./model.js";

export interface RadialChartInput extends Omit<RadialChartSpec, "kind" | "hidden"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

export function radialChartModel(
  input: RadialChartInput,
  hidden: readonly string[],
): ChartModel<RadialChartSpec> {
  const { data, index, series, valueFormat, indexFormat, locale } = input;
  const resolved = resolveSeries(series, hidden);
  return {
    spec: {
      kind: "radial",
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
      max: input.max,
    },
    height: input.height,
    // A row per spoke and a column per series shown.
    table: chartTable(data, index, resolved, {
      indexLabel: input.indexLabel ?? index,
      valueFormat,
      indexFormat,
      locale,
    }),
    // Bars are keyed with a square, lines and washes with a line.
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(resolved, "radial", (input.variant ?? "bar") === "bar" ? "rect" : "line")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
