/** The radar chart's model: a line chart's table and legend, a row per spoke. */
import { legendItems, showLegend } from "../legend.js";
import type { RadarChartSpec } from "../renderers/radar.js";
import { resolveSeries, toggleHidden } from "../series.js";
import { chartTable } from "../table.js";
import type { ChartModel } from "./model.js";

export interface RadarChartInput extends Omit<RadarChartSpec, "kind" | "hidden"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

export function radarChartModel(
  input: RadarChartInput,
  hidden: readonly string[],
): ChartModel<RadarChartSpec> {
  const { data, index, series, valueFormat, indexFormat, locale } = input;
  const resolved = resolveSeries(series, hidden);
  return {
    spec: {
      kind: "radar",
      data,
      index,
      series,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      max: input.max,
    },
    height: input.height,
    // A row per spoke and a column per series: the values the polygons pass through.
    table: chartTable(data, index, resolved, {
      indexLabel: input.indexLabel ?? index,
      valueFormat,
      indexFormat,
      locale,
    }),
    // Each polygon is keyed by its line.
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(resolved, "radar")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
