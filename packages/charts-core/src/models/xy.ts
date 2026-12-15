/** The model line, area and bar charts share. */
import { legendItems, showLegend } from "../legend.js";
import type { XYChartSpec } from "../renderers/xy.js";
import { divergingSeries } from "../scales.js";
import { resolveSeries, toggleHidden, windowRows } from "../series.js";
import { chartTable } from "../table.js";
import { zoomEnabled, zoomSpecOf, zoomStripHeight } from "../zoom/spec.js";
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
  const bySlot = resolveSeries(series, hidden);
  // A diverging bar chart colours its series by their place on the diverging
  // scale, and a stacked area is a solid band, keyed as a bar is.
  const diverging = kind === "bar" && input.layout === "diverging";
  const resolved = diverging ? divergingSeries(bySlot) : bySlot;
  const solidArea =
    kind === "area" &&
    (input.layout === "stacked" || input.layout === "expanded" || input.layout === "stream");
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
      syncId: input.syncId,
      curve: input.curve,
      layout: input.layout,
      orientation: input.orientation,
      valueLabels: input.valueLabels,
      yDomain: input.yDomain,
      grid: input.grid,
      references: input.references,
      points: input.points,
      endLabels: input.endLabels,
      yReverse: input.yReverse,
      window: input.window,
      bands: input.bands,
      ...zoomSpecOf(input),
    },
    // A zoomable chart's box holds its brush strip under the plot.
    height: input.height + zoomStripHeight(input),
    // The rows the plot draws: a windowed chart's table keeps to its window.
    // A zoomable chart's table keeps every row, whatever the range or window.
    table: chartTable(zoomEnabled(input) ? data : windowRows(data, input.window), index, resolved, {
      indexLabel: input.indexLabel ?? index,
      valueFormat,
      indexFormat,
      locale,
      references: input.references,
      bands: kind === "line" ? input.bands : undefined,
    }),
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(resolved, kind, solidArea ? "rect" : undefined)
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
