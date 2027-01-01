/**
 * The waffle chart's model: the parts folded and keyed as a donut's are, a
 * legend of them, and a table of each part's value and its share of the whole
 * the grid stands for.
 */
import { chartLocale, formatValue } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import { waffleLayout, type WaffleChartSpec } from "../renderers/waffle.js";
import { OTHER_LABEL } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface WaffleChartInput extends Omit<WaffleChartSpec, "kind" | "hidden"> {
  /** The part column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** The value column's header in the table view. Default: `value`. */
  valueLabel?: string;
  /** The share column's header in the table view. Default: "Share". */
  shareLabel?: string;
  legend?: boolean | "auto";
}

export function waffleChartModel(
  input: WaffleChartInput,
  hidden: readonly string[],
): ChartModel<WaffleChartSpec> {
  const { data, index, value, valueFormat, locale } = input;
  const otherLabel = input.otherLabel ?? OTHER_LABEL;
  const spec: WaffleChartSpec = {
    kind: "waffle",
    data,
    index,
    value,
    hidden,
    total: input.total,
    otherLabel,
    palette: input.palette,
    height: input.height,
    valueFormat,
    locale,
    tooltip: input.tooltip,
  };
  const layout = waffleLayout(spec);
  const { categories, whole } = layout;
  const share = new Intl.NumberFormat(chartLocale(locale), {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? index,
    columns: [
      { key: "value", label: input.valueLabel ?? value },
      { key: "share", label: input.shareLabel ?? "Share" },
    ],
    rows: categories
      .filter((c) => !c.hidden)
      .map((c) => ({
        key: c.key,
        header: c.label,
        cells: [
          formatValue(c.value, valueFormat, locale),
          whole > 0 ? share.format(c.value / whole) : "–",
        ],
      })),
  };
  return {
    spec,
    height: input.height,
    table,
    legendItems: showLegend(input.legend ?? "auto", categories.length)
      ? legendItems(categories, "waffle")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      if (hidden.includes(key)) return hidden.filter((k) => k !== key);
      return categories.filter((c) => !c.hidden).length > 1 ? [...hidden, key] : null;
    },
  };
}
