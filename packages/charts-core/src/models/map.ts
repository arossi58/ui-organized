/**
 * The map chart's model: a table whose columns follow the variant, and a
 * legend: a choropleth's graded scale, shown unless turned off, or for the
 * other variants a key of their one measure, shown only when asked for.
 *
 * - A choropleth: each row's area, by the shape's name where it names one,
 *   and its value.
 * - Bubbles: each place, its longitude and latitude, and its value.
 * - Vectors: the same, and the arrow's direction.
 * - Routes: each route's two ends, and its value.
 */
import { formatValue } from "../format.js";
import { legendItems, showLegend } from "../legend.js";
import {
  MAP_COLOR,
  MAP_LABELS,
  bearingText,
  degreesText,
  mapItems,
  mapScale,
  type MapChartSpec,
  type MapItem,
} from "../renderers/map.js";
import { scaleLegend, type ChartScaleLegend } from "../scales.js";
import { toNumber, type ResolvedSeries } from "../series.js";
import type { ChartTableModel } from "../table.js";
import type { ChartModel } from "./model.js";

export interface MapChartInput extends Omit<MapChartSpec, "kind"> {
  /** The table's first column header: the index's, or the route's start. Default: the field. */
  indexLabel?: string;
  /** The longitude and latitude columns' headers. Default "Longitude" and "Latitude". */
  lonLabel?: string;
  latLabel?: string;
  /** A route's ends' column headers. Default: the fields. */
  fromLabel?: string;
  toLabel?: string;
  /**
   * A choropleth's scale legend shows unless this is `false`; the other
   * variants' key of their one measure only when it is `true`.
   */
  legend?: boolean | "auto";
}

/** The table's columns, each with how it writes a row's cell. */
function mapTable(input: MapChartInput, items: readonly MapItem[]): ChartTableModel {
  const variant = input.variant ?? "choropleth";
  const { locale } = input;
  const value = {
    key: input.value,
    label: input.valueLabel ?? input.value,
    cell: (item: MapItem) => formatValue(item.value, input.valueFormat, locale),
  };
  let indexLabel: string;
  let columns: { key: string; label: string; cell: (item: MapItem) => string }[];
  if (variant === "choropleth") {
    indexLabel = input.indexLabel ?? input.index ?? "";
    columns = [value];
  } else if (variant === "routes") {
    indexLabel = input.fromLabel ?? input.from ?? "";
    columns = [
      {
        key: input.to ?? "to",
        label: input.toLabel ?? input.to ?? "",
        cell: (item) => item.toName ?? "",
      },
      value,
    ];
  } else {
    const lon = input.lon ?? "lon";
    const lat = input.lat ?? "lat";
    indexLabel = input.indexLabel ?? input.index ?? "";
    columns = [
      {
        key: lon,
        label: input.lonLabel ?? MAP_LABELS.lon,
        cell: (item) => degreesText(toNumber(item.row[lon]), locale),
      },
      {
        key: lat,
        label: input.latLabel ?? MAP_LABELS.lat,
        cell: (item) => degreesText(toNumber(item.row[lat]), locale),
      },
    ];
    if (variant === "vectors")
      columns.push({
        key: input.direction ?? "direction",
        label: input.directionLabel ?? MAP_LABELS.direction,
        cell: (item) => bearingText(item.bearing, locale),
      });
    columns.push(value);
  }
  return {
    indexLabel,
    columns: columns.map(({ key, label }) => ({ key, label })),
    rows: items.map((item) => ({
      key: `${item.position}`,
      // A route's row is headed by where it starts; every other by its name.
      header: variant === "routes" ? (item.fromName ?? "") : item.title,
      cells: columns.map((column) => column.cell(item)),
    })),
  };
}

export function mapChartModel(
  input: MapChartInput,
  hidden: readonly string[],
): ChartModel<MapChartSpec> {
  void hidden;
  const variant = input.variant ?? "choropleth";
  const items = mapItems(input);
  const valueLabel = input.valueLabel ?? input.value;
  const drawn = items.filter((item) => item.drawn);
  // A choropleth's colour is its value, so its legend is the scale's: the
  // steps its areas take, between the least and most values drawn.
  let scale: ChartScaleLegend | null = null;
  if (variant === "choropleth" && input.legend !== false && drawn.length) {
    const { kind, domain } = mapScale(drawn.map((item) => item.value as number));
    scale = scaleLegend(kind, valueLabel, domain, (v) =>
      formatValue(v, input.valueFormat, input.locale),
    );
  }
  const measure: ResolvedSeries = {
    key: input.value,
    label: valueLabel,
    color: 1,
    colorVar: MAP_COLOR,
    hidden: false,
  };
  return {
    spec: {
      kind: "map",
      data: input.data,
      topology: input.topology,
      object: input.object,
      variant: input.variant,
      projection: input.projection,
      center: input.center,
      graticule: input.graticule,
      index: input.index,
      match: input.match,
      value: input.value,
      valueLabel,
      lon: input.lon,
      lat: input.lat,
      direction: input.direction,
      directionLabel: input.directionLabel,
      from: input.from,
      to: input.to,
      places: input.places,
      height: input.height,
      valueFormat: input.valueFormat,
      locale: input.locale,
      tooltip: input.tooltip,
    },
    height: input.height,
    table: mapTable(input, items),
    // One measure, named by the caption: a key only when asked for, drawn as
    // the variant draws it. A choropleth has its scale instead.
    legendItems:
      variant !== "choropleth" && showLegend(input.legend ?? "auto", 1)
        ? legendItems([measure], "map", variant === "bubble" ? "point" : "line")
        : null,
    scale,
    isEmpty: input.data.length === 0,
    readouts: input.tooltip !== false && drawn.length > 0,
    // Hiding the one measure would leave nothing.
    nextHidden: () => null,
  };
}
