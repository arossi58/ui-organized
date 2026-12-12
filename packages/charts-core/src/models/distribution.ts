/**
 * The distribution chart's model: a table of each group's summary, the
 * numbers its box plot draws, and a legend of its one measure, shown only
 * when asked for. A ridgeline's plot grows with its groups.
 */
import { formatIndex, inferIndexType } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import {
  DISTRIBUTION_COLOR,
  distributionGroups,
  ridgelineHeight,
  type DistributionChartSpec,
} from "../renderers/distribution.js";
import type { ResolvedSeries } from "../series.js";
import {
  DISTRIBUTION_LABELS,
  distributionTable,
  type DistributionLabels,
} from "../tables/distribution.js";
import type { ChartModel } from "./model.js";

export interface DistributionChartInput extends Omit<DistributionChartSpec, "kind" | "labels"> {
  /** The index column's header in the table view. Default: `index`. */
  indexLabel?: string;
  /** Names for the summary's columns in the table and the readout. Each defaults to its English name. */
  summaryLabels?: Partial<DistributionLabels>;
  legend?: boolean | "auto";
}

export function distributionChartModel(
  input: DistributionChartInput,
  hidden: readonly string[],
): ChartModel<DistributionChartSpec> {
  void hidden;
  const { data, index, value, valueFormat, indexFormat, locale } = input;
  const variant = input.variant ?? "box";
  const labels = { ...DISTRIBUTION_LABELS, ...input.summaryLabels };
  const valueLabel = input.valueLabel ?? value;
  const { groups } = distributionGroups(data, index, value);
  const type = inferIndexType(data, index);
  const table = distributionTable(
    groups.map((group) => ({
      key: group.key,
      header: formatIndex(group.name, type, indexFormat, locale) || "–",
      summary: group.summary,
    })),
    { indexLabel: input.indexLabel ?? index, labels, valueFormat, locale },
  );
  const measure: ResolvedSeries = {
    key: value,
    label: valueLabel,
    color: 1,
    colorVar: DISTRIBUTION_COLOR,
    hidden: false,
  };
  const drawn = groups.some((group) => group.summary !== null);
  // A ridgeline gives each group a row, so many groups make a taller plot.
  const height =
    variant === "ridgeline" ? Math.max(input.height, ridgelineHeight(groups.length)) : input.height;
  return {
    spec: {
      kind: "distribution",
      data,
      index,
      value,
      valueLabel,
      height,
      indexFormat,
      valueFormat,
      locale,
      tooltip: input.tooltip,
      variant,
      labels: input.summaryLabels,
    },
    height,
    table,
    // One measure, its groups named by the axis: a legend only when asked for.
    legendItems: showLegend(input.legend ?? "auto", 1)
      ? legendItems([measure], "distribution", variant === "beeswarm" ? "point" : "rect")
      : null,
    isEmpty: !drawn,
    readouts: input.tooltip !== false && drawn,
    // Hiding the one measure would leave nothing.
    nextHidden: () => null,
  };
}
