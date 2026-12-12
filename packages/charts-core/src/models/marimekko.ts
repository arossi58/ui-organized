/**
 * The marimekko's model: a table of every cell with its shares, and a legend
 * of the series that hides them, the columns laid out again from what is left.
 */
import { legendItems, showLegend } from "../legend.js";
import {
  MARIMEKKO_SHARE_LABELS,
  marimekkoView,
  type MarimekkoChartSpec,
} from "../renderers/marimekko.js";
import { toggleHidden } from "../series.js";
import { marimekkoTable } from "../tables/marimekko.js";
import type { ChartModel } from "./model.js";

export interface MarimekkoChartInput extends Omit<MarimekkoChartSpec, "kind" | "hidden"> {
  /** The table's first column header, naming the columns. Default: `index`. */
  indexLabel?: string;
  /** The table's series column header. Default "Series". */
  seriesLabel?: string;
  /** The table's value column header. Default "Value". */
  valueLabel?: string;
  legend?: boolean | "auto";
}

/** The table's series and value headers, unless the input names them. */
export const MARIMEKKO_TABLE_LABELS = { series: "Series", value: "Value" };

export function marimekkoChartModel(
  input: MarimekkoChartInput,
  hidden: readonly string[],
): ChartModel<MarimekkoChartSpec> {
  const { data, index, series, valueFormat, indexFormat, locale } = input;
  const view = marimekkoView(input, hidden);
  return {
    spec: {
      kind: "marimekko",
      data,
      index,
      series,
      hidden,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      columnShareLabel: input.columnShareLabel,
      totalShareLabel: input.totalShareLabel,
      labels: input.labels,
      grid: input.grid,
    },
    height: input.height,
    table: marimekkoTable(view.items, {
      indexLabel: input.indexLabel ?? index,
      seriesLabel: input.seriesLabel ?? MARIMEKKO_TABLE_LABELS.series,
      valueLabel: input.valueLabel ?? MARIMEKKO_TABLE_LABELS.value,
      columnShareLabel: input.columnShareLabel ?? MARIMEKKO_SHARE_LABELS.column,
      totalShareLabel: input.totalShareLabel ?? MARIMEKKO_SHARE_LABELS.total,
      valueFormat,
      locale,
    }),
    legendItems: showLegend(input.legend ?? "auto", series.length)
      ? legendItems(view.resolved, "marimekko")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && view.steps.length > 0,
    nextHidden(key) {
      const next = toggleHidden(series, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
