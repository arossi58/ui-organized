/**
 * The heatmap's model: a matrix for a table, rows by columns as the grid
 * draws them, and a scale legend of the colour, in place of a series legend.
 */
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { heatmapLayout, type HeatmapChartSpec } from "../renderers/heatmap.js";
import { scaleLegend } from "../scales.js";
import { matrixTable } from "../tables/matrix.js";
import type { ChartModel } from "./model.js";

export interface HeatmapChartInput extends Omit<HeatmapChartSpec, "kind"> {
  /** The table's first column header, naming the rows. Default: `y`. */
  yLabel?: string;
  /** Whether the scale legend shows. `"auto"` (the default) and true show it; false hides it. */
  legend?: boolean | "auto";
}

export function heatmapChartModel(
  input: HeatmapChartInput,
  hidden: readonly string[],
): ChartModel<HeatmapChartSpec> {
  void hidden;
  const { data, x, y, value, valueFormat, locale } = input;
  const colorScale = input.colorScale ?? "sequential";
  const layout = heatmapLayout(data, x, y, value, colorScale);
  const xType = inferIndexType(data, x);
  const yType = inferIndexType(data, y);
  const valueLabel = input.valueLabel ?? value;
  const format = (v: number | null) => formatValue(v, valueFormat, locale);
  const columns = layout.columns.map((c) => formatIndex(c.value, xType, input.xFormat, locale));
  const table = matrixTable({
    indexLabel: input.yLabel ?? y,
    rows: layout.rows.map((r) => formatIndex(r.value, yType, input.yFormat, locale)),
    columns,
    cell: (r, c) => format(layout.cells[r * columns.length + c]!.value),
  });
  const drawn = layout.cells.length > 0;
  return {
    spec: {
      kind: "heatmap",
      data,
      x,
      y,
      value,
      valueLabel,
      xFormat: input.xFormat,
      yFormat: input.yFormat,
      colorScale,
      valueLabels: input.valueLabels,
      height: input.height,
      valueFormat,
      locale,
      tooltip: input.tooltip,
    },
    height: input.height,
    table,
    legendItems: null,
    scale:
      drawn && input.legend !== false
        ? scaleLegend(colorScale, valueLabel, layout.domain, (v) => format(v))
        : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && drawn,
    nextHidden: () => null,
  };
}
