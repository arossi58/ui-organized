import type {
  ChartDatum,
  ChartMapProjection,
  ChartMapVariant,
  ChartTopology,
} from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../../types.js";

export interface MapChartProps extends ChartFrameProps {
  /**
   * The shapes, as TopoJSON: `worldCountries` or `usStates` from
   * `@ui-organized/charts-core/maps`, or any topology of your own. Required,
   * so no map data reaches a page that doesn't draw one.
   */
  topology: ChartTopology;
  /** Which of the topology's objects to draw (`"countries"`, `"land"`, `"states"`). Default: its first. */
  object?: string;
  /** One row per area, place or route. */
  data: readonly ChartDatum[];
  /**
   * What the map draws. `choropleth` (the default) fills each area by its
   * value; `bubble` sizes a circle at each place; `routes` draws a
   * great-circle arc between two places; `vectors` points an arrow at each
   * place.
   */
  variant?: ChartMapVariant;
  /**
   * How the sphere is laid flat: `equalEarth` (the default), `mercator`,
   * `albersUsa` for the United States, or `globe`, which the reader turns by
   * dragging, by Shift and the arrow keys, or by stepping to a value.
   */
  projection?: ChartMapProjection;
  /** `[longitude, latitude]` to centre on. A flat world map takes only the longitude. */
  center?: readonly [number, number];
  /** Lines of latitude and longitude every 10°, on a whole-world projection. Default true. */
  graticule?: boolean;
  /** The field naming each row: its area on a choropleth, its place on a bubble or vector map. */
  index?: string;
  /** What a choropleth's `index` matches on each shape: its `id` (the default), or a property, such as `"name"`. */
  match?: string;
  /** The field holding each row's value: an area's colour, a bubble's size, a route's width, an arrow's length. */
  value: string;
  /** The table's first column header. Default: `index`, or `from` for routes. */
  indexLabel?: string;
  /** What the table and the readout call the value. Default: `value`. */
  valueLabel?: string;
  /** The fields holding a bubble's or an arrow's longitude and latitude. Default `"lon"` and `"lat"`. */
  lon?: string;
  lat?: string;
  /** Their columns' headers. Default "Longitude" and "Latitude". */
  lonLabel?: string;
  latLabel?: string;
  /** The field holding where each arrow points, in degrees clockwise from north. */
  direction?: string;
  /** What the table and the readout call the direction. Default "Direction". */
  directionLabel?: string;
  /** The fields naming each route's start and end, each a key of `places`. */
  from?: string;
  to?: string;
  /** Their columns' headers. Default: the fields. */
  fromLabel?: string;
  toLabel?: string;
  /** Where each place a route names is, as `[longitude, latitude]`. */
  places?: Readonly<Record<string, readonly [number, number]>>;
}
