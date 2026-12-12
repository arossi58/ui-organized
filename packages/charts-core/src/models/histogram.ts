/**
 * The histogram chart's model: a table of the bins, with what the variant
 * reads at each for every shown group, and a legend of the groups.
 *
 * The rows are the bins whatever the variant, so the table checks the
 * picture: a bin's span and its counts for bars, the density at each bin's
 * middle for a curve, the share at or below each bin's upper edge for an
 * ECDF. Each is a row the keyboard steps to and the pointer reads.
 */
import { legendItems, showLegend } from "../legend.js";
import {
  HISTOGRAM_LABELS,
  histogramCell,
  histogramLayout,
  histogramRowHeader,
  histogramSeries,
  type HistogramChartSpec,
} from "../renderers/histogram.js";
import { toggleHidden } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface HistogramChartInput extends Omit<HistogramChartSpec, "kind" | "hidden"> {
  legend?: boolean | "auto";
}

export function histogramChartModel(
  input: HistogramChartInput,
  hidden: readonly string[],
): ChartModel<HistogramChartSpec> {
  const { data, value, group, bins, bandwidth, valueFormat, locale } = input;
  const variant = input.variant ?? "histogram";
  const measureLabel = input.measureLabel ?? HISTOGRAM_LABELS[variant];
  const layout = histogramLayout(data, value, group, bins, bandwidth);
  const series = histogramSeries({ data, value, group, hidden, variant, measureLabel });
  const shown = series.filter((s) => !s.hidden);
  const table: ChartTableModel = {
    indexLabel: input.valueLabel ?? value,
    columns: shown.map((s) => ({ key: s.key, label: s.label })),
    rows: layout.bins.map((bin, i) => ({
      key: `${i}`,
      header: histogramRowHeader(bin, variant, valueFormat, locale),
      cells: shown.map((s) => histogramCell(layout, s.key, i, variant, locale)),
    })),
  };
  const isEmpty = layout.bins.length === 0;
  return {
    spec: {
      kind: "histogram",
      data,
      value,
      variant,
      group,
      hidden,
      height: input.height,
      valueLabel: input.valueLabel,
      measureLabel,
      bins,
      bandwidth,
      grid: input.grid,
      valueFormat,
      locale,
      tooltip: input.tooltip,
    },
    height: input.height,
    table,
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(series, "histogram", variant === "histogram" ? "rect" : "line")
      : null,
    isEmpty,
    readouts: input.tooltip !== false && !isEmpty,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
