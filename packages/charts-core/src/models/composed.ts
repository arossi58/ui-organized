/**
 * The composed chart's model: an XY chart's table and legend, with each
 * series keyed as it is drawn and each on the second axis marked as such.
 */
import { legendItems, showLegend } from "../legend.js";
import { isSecondary, type ComposedChartSpec } from "../renderers/composed.js";
import { resolveSeries, toggleHidden } from "../series.js";
import { chartTable } from "../table.js";
import { zoomSpecOf, zoomStripHeight } from "../zoom/spec.js";
import type { ChartModel } from "./model.js";

export interface ComposedChartInput extends Omit<ComposedChartSpec, "kind" | "hidden"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
  /**
   * How the legend marks a series read against the right axis, after its
   * name: "Conversion rate (right axis)". Default `"right axis"`.
   */
  secondaryAxisLabel?: string;
}

export function composedChartModel(
  input: ComposedChartInput,
  hidden: readonly string[],
): ChartModel<ComposedChartSpec> {
  const { data, index, series, valueFormat, secondaryValueFormat, indexFormat, locale } = input;
  const onRight = (key: string) => {
    const s = series.find((one) => one.key === key);
    return s !== undefined && isSecondary(s, series);
  };
  // A series on the second axis is written in its units wherever it appears.
  const resolved = resolveSeries(series, hidden).map((s) =>
    onRight(s.key) ? { ...s, format: s.format ?? secondaryValueFormat } : s,
  );
  const typeOf = (key: string) => series.find((s) => s.key === key)?.type;
  const suffix = input.secondaryAxisLabel ?? "right axis";
  return {
    spec: {
      kind: "composed",
      data,
      index,
      series,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      secondaryValueFormat,
      locale,
      tooltip: input.tooltip,
      syncId: input.syncId,
      curve: input.curve,
      yDomain: input.yDomain,
      grid: input.grid,
      references: input.references,
      ...zoomSpecOf(input),
    },
    // A zoomable chart's box holds its brush strip under the plot; its table
    // keeps every row, whatever the range.
    height: input.height + zoomStripHeight(input),
    table: chartTable(data, index, resolved, {
      indexLabel: input.indexLabel ?? index,
      valueFormat,
      indexFormat,
      locale,
      references: input.references,
    }),
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(resolved, "composed").map((item) => ({
          ...item,
          // Keyed as drawn: a bar's square, a line's or an area's edge.
          shape: typeOf(item.key) === "bar" ? "rect" : "line",
          label: onRight(item.key) && suffix ? `${item.label} (${suffix})` : item.label,
        }))
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
