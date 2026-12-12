/** The gauge chart's model: a row per ring, with its value, its maximum and the share it fills. */
import { legendItems, showLegend } from "../legend.js";
import {
  gaugeCategories,
  GAUGE_LABELS,
  shareText,
  type GaugeChartSpec,
} from "../renderers/gauge.js";
import { formatValue } from "../format.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface GaugeChartInput extends Omit<GaugeChartSpec, "kind" | "hidden"> {
  /** The ring column's header in the table view. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

export function gaugeChartModel(
  input: GaugeChartInput,
  hidden: readonly string[],
): ChartModel<GaugeChartSpec> {
  const { data, index, value, max, valueFormat, locale } = input;
  const categories = gaugeCategories(data, index, value, max, hidden);
  const shown = categories.filter((c) => !c.hidden);
  const labels = {
    value: input.valueLabel ?? value,
    max: input.maxLabel ?? GAUGE_LABELS.max,
    share: input.shareLabel ?? GAUGE_LABELS.share,
  };
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? index,
    columns: [
      { key: "value", label: labels.value },
      { key: "max", label: labels.max },
      { key: "share", label: labels.share },
    ],
    // A ring the legend hides leaves the table, as it leaves the plot.
    rows: shown.map((c) => ({
      key: c.key,
      header: c.label,
      cells: [
        formatValue(c.value, valueFormat, locale),
        formatValue(c.max, valueFormat, locale),
        shareText(c.share, locale),
      ],
    })),
  };
  return {
    spec: {
      kind: "gauge",
      data,
      index,
      value,
      max,
      hidden,
      height: input.height,
      shape: input.shape,
      centerLabel: input.centerLabel,
      centerValue: input.centerValue,
      valueLabel: input.valueLabel,
      maxLabel: input.maxLabel,
      shareLabel: input.shareLabel,
      valueFormat,
      locale,
      tooltip: input.tooltip,
    },
    height: input.height,
    table,
    // Rings are keyed with a square, as a bar is; a single ring needs no key.
    legendItems: showLegend(input.legend ?? "auto", categories.length)
      ? legendItems(
          categories.map((c) => ({ ...c, value: c.value ?? 0 })),
          "gauge",
          "rect",
        )
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      if (hidden.includes(key)) return hidden.filter((k) => k !== key);
      return shown.length > 1 ? [...hidden, key] : null;
    },
  };
}
