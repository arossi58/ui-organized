/**
 * The funnel chart's model: a table of each stage's value and the two rates
 * that go with it, and a legend of its one measure, shown only when asked for.
 */
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import {
  FUNNEL_COLOR,
  FUNNEL_LABELS,
  funnelLayout,
  rateText,
  type FunnelChartSpec,
} from "../renderers/funnel.js";
import type { ResolvedSeries } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface FunnelChartInput extends Omit<FunnelChartSpec, "kind" | "labels"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** What the rate from the stage before is called. Default `"Conversion"`. */
  conversionLabel?: string;
  /** What the rate from the first stage is called. Default `"Overall"`. */
  overallLabel?: string;
  legend?: boolean | "auto";
}

export function funnelChartModel(
  input: FunnelChartInput,
  hidden: readonly string[],
): ChartModel<FunnelChartSpec> {
  void hidden;
  const { data, index, value, valueFormat, indexFormat, locale } = input;
  const labels = {
    conversion: input.conversionLabel ?? FUNNEL_LABELS.conversion,
    overall: input.overallLabel ?? FUNNEL_LABELS.overall,
  };
  const valueLabel = input.valueLabel ?? value;
  const { stages } = funnelLayout(data, value);
  const measure: ResolvedSeries = {
    key: value,
    label: valueLabel,
    color: 1,
    colorVar: FUNNEL_COLOR,
    hidden: false,
  };
  const type = inferIndexType(data, index);
  const table: ChartTableModel = {
    indexLabel: input.indexLabel ?? index,
    columns: [
      { key: "value", label: valueLabel },
      { key: "conversion", label: labels.conversion },
      { key: "overall", label: labels.overall },
    ],
    rows: stages.map((stage, i) => ({
      key: `${i}`,
      header: formatIndex(data[i]![index], type, indexFormat, locale),
      cells: [
        formatValue(stage.value, valueFormat, locale),
        rateText(stage.conversion, locale),
        rateText(stage.overall, locale),
      ],
    })),
  };
  return {
    spec: {
      kind: "funnel",
      data,
      index,
      value,
      valueLabel,
      height: input.height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      orientation: input.orientation,
      valueLabels: input.valueLabels,
      conversionLabels: input.conversionLabels,
      labels,
    },
    height: input.height,
    table,
    // One measure, named by the caption: a legend only when asked for.
    legendItems: showLegend(input.legend ?? "auto", 1) ? legendItems([measure], "funnel") : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    // Hiding the one measure would leave nothing.
    nextHidden: () => null,
  };
}
