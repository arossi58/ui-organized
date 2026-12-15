/** The donut chart's model. */
import { legendItems, showLegend } from "../legend.js";
import type { DonutChartSpec } from "../renderers/donut.js";
import { donutCategories, OTHER_LABEL, paletteSlots } from "../series.js";
import { donutTable } from "../table.js";
import type { ChartModel } from "./model.js";

export interface DonutChartInput extends Omit<DonutChartSpec, "kind" | "hidden"> {
  /** The slice column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** The value column's header in the table view. Default: `value`. */
  valueLabel?: string;
  legend?: boolean | "auto";
}

export function donutChartModel(
  input: DonutChartInput,
  hidden: readonly string[],
): ChartModel<DonutChartSpec> {
  const { data, index, value, valueFormat, locale } = input;
  const otherLabel = input.otherLabel ?? OTHER_LABEL;
  const categories = donutCategories(
    data,
    index,
    value,
    hidden,
    otherLabel,
    paletteSlots(input.palette),
  );
  return {
    spec: {
      kind: "donut",
      data,
      index,
      value,
      hidden,
      height: input.height,
      centerLabel: input.centerLabel,
      centerValue: input.centerValue,
      otherLabel,
      palette: input.palette,
      shape: input.shape,
      angle: input.angle,
      valueFormat,
      locale,
      tooltip: input.tooltip,
    },
    height: input.height,
    table: donutTable(categories, {
      indexLabel: input.indexLabel ?? index,
      valueLabel: input.valueLabel ?? value,
      valueFormat,
      locale,
    }),
    legendItems: showLegend(input.legend ?? "auto", categories.length)
      ? legendItems(categories, "donut")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      if (hidden.includes(key)) return hidden.filter((k) => k !== key);
      return categories.filter((c) => !c.hidden).length > 1 ? [...hidden, key] : null;
    },
  };
}
