/** The scatter chart's model, and how its points read in the readout and the table. */
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import { hexbinLayout, hexbinOn, hexbinTexts } from "../renderers/hexbin.js";
import type { ScatterChartSpec } from "../renderers/scatter.js";
import { scaleLegend } from "../scales.js";
import { groupKey, pointGroups, toggleHidden, toNumber, type ResolvedSeries } from "../series.js";
import { pointsTable, type PointsTableColumn } from "../tables/points.js";
import type { ChartTableModel } from "../table.js";
import type { ChartDatum, ChartIndexType } from "../types.js";
import type { ChartModel } from "./model.js";

export interface ScatterChartInput extends Omit<ScatterChartSpec, "kind" | "hidden"> {
  /** The table's first column header, with an `index`. Default: `index`. */
  indexLabel?: string;
  legend?: boolean | "auto";
}

/**
 * A scatter's fields, each with its name and how its values are written: the
 * same for the readout, the keyboard's announcement and the table, so the
 * three never disagree. Names default to the fields themselves.
 */
export interface ScatterFields {
  /** What `x` holds: a number, a date, or a category placed by its first row. */
  xType: ChartIndexType;
  /** Every group, hidden ones too, in colour order. One, named for `y`, with no `group`. */
  groups: ResolvedSeries[];
  /** The group a row is in. */
  groupOf(row: ChartDatum): ResolvedSeries;
  /** Whether a row is drawn: its group is shown. Its values may still be missing. */
  shown(row: ChartDatum): boolean;
  /** A row's point name, with an `index`. */
  name?: (row: ChartDatum) => string;
  x: { label: string; text(row: ChartDatum): string };
  y: { label: string; text(row: ChartDatum): string };
  size?: { label: string; text(row: ChartDatum): string };
  /** The group's name, as a field of its own, with a `group`. */
  group?: { label: string; text(row: ChartDatum): string };
}

export function scatterFields(spec: Omit<ScatterChartSpec, "kind">): ScatterFields {
  const { data, locale } = spec;
  const xType = inferIndexType(data, spec.x);
  const groups = pointGroups(
    data,
    spec.group,
    { key: spec.y, label: spec.yLabel ?? spec.y },
    spec.hidden,
  );
  const byKey = new Map(groups.map((g) => [g.key, g]));
  const groupOf = (row: ChartDatum) =>
    (spec.group === undefined ? groups[0] : byKey.get(groupKey(row, spec.group))) ?? groups[0]!;
  const indexType = spec.index === undefined ? "category" : inferIndexType(data, spec.index);
  const index = spec.index;
  const size = spec.size;
  const group = spec.group;
  return {
    xType,
    groups,
    groupOf,
    shown: (row) => !groupOf(row).hidden,
    name:
      index === undefined
        ? undefined
        : (row) => formatIndex(row[index], indexType, undefined, locale),
    x: {
      label: spec.xLabel ?? spec.x,
      text: (row) => {
        const value = row[spec.x];
        if (value === null || value === undefined) return "–";
        return formatIndex(value, xType, spec.xFormat, locale);
      },
    },
    y: {
      label: spec.yLabel ?? spec.y,
      text: (row) => formatValue(toNumber(row[spec.y]), spec.valueFormat, locale),
    },
    size:
      size === undefined
        ? undefined
        : {
            label: spec.sizeLabel ?? size,
            text: (row) => formatValue(toNumber(row[size]), spec.sizeFormat, locale),
          },
    group:
      group === undefined
        ? undefined
        : { label: spec.groupLabel ?? group, text: (row) => groupOf(row).label },
  };
}

/**
 * The table: a row per point in a shown group, in the data's order. A named
 * point is headed by its name, then its x; an unnamed one is headed by its x.
 * Then y, the size and the group, each that the chart has.
 */
function scatterTable(spec: ScatterChartInput & { hidden: readonly string[] }) {
  const fields = scatterFields(spec);
  const column = (key: string, field: { label: string; text(row: ChartDatum): string }) =>
    ({ key, label: field.label, cell: field.text }) satisfies PointsTableColumn;
  const columns: PointsTableColumn[] = [];
  if (fields.name) columns.push(column(spec.x, fields.x));
  columns.push(column(spec.y, fields.y));
  if (fields.size && spec.size !== undefined) columns.push(column(spec.size, fields.size));
  if (fields.group && spec.group !== undefined) columns.push(column(spec.group, fields.group));
  return pointsTable(spec.data.filter(fields.shown), {
    indexLabel: fields.name ? (spec.indexLabel ?? spec.index!) : fields.x.label,
    header: fields.name ?? fields.x.text,
    columns,
  });
}

/**
 * A hexbin's model: a row per hexagon with points in it, in the order the
 * keyboard steps (row by row from the top, left to right), headed by its
 * extent across, then its extent up and its count; and the scale legend in
 * place of the groups', which a hexbin leaves out.
 */
function hexbinModel(
  input: ScatterChartInput,
  spec: ScatterChartSpec,
): ChartModel<ScatterChartSpec> {
  const layout = hexbinLayout(input);
  const texts = hexbinTexts(input, layout);
  const table: ChartTableModel = {
    indexLabel: texts.xLabel,
    columns: [
      { key: input.y, label: texts.yLabel },
      { key: "count", label: texts.countLabel },
    ],
    rows: layout.cells.map((cell) => ({
      key: cell.key,
      header: texts.x(cell),
      cells: [texts.y(cell), texts.count(cell)],
    })),
  };
  const isEmpty = layout.cells.length === 0;
  return {
    spec,
    height: input.height,
    table,
    legendItems: null,
    scale: isEmpty
      ? null
      : scaleLegend("sequential", texts.countLabel, layout.countDomain, (v) =>
          formatValue(v, undefined, input.locale),
        ),
    isEmpty,
    readouts: input.tooltip !== false && !isEmpty,
    nextHidden: () => null,
  };
}

export function scatterChartModel(
  input: ScatterChartInput,
  hidden: readonly string[],
): ChartModel<ScatterChartSpec> {
  const { data } = input;
  const fields = scatterFields({ ...input, hidden });
  const spec: ScatterChartSpec = {
    kind: "scatter",
    data,
    x: input.x,
    y: input.y,
    size: input.size,
    group: input.group,
    index: input.index,
    hidden,
    height: input.height,
    xLabel: input.xLabel,
    yLabel: input.yLabel,
    sizeLabel: input.sizeLabel,
    groupLabel: input.groupLabel,
    xFormat: input.xFormat,
    valueFormat: input.valueFormat,
    sizeFormat: input.sizeFormat,
    xDomain: input.xDomain,
    yDomain: input.yDomain,
    grid: input.grid,
    variant: input.variant,
    hexbinColumns: input.hexbinColumns,
    countLabel: input.countLabel,
    locale: input.locale,
    tooltip: input.tooltip,
  };
  if (hexbinOn(input)) return hexbinModel(input, spec);
  return {
    spec,
    height: input.height,
    table: scatterTable({ ...input, hidden }),
    legendItems: showLegend(input.legend ?? "auto", fields.groups.length)
      ? legendItems(fields.groups, "scatter")
      : null,
    isEmpty: data.length === 0,
    readouts: input.tooltip !== false && data.length > 0,
    nextHidden(key) {
      const next = toggleHidden(fields.groups, hidden, key);
      return next.length === hidden.length ? null : next;
    },
  };
}
