import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  mapChartModel,
  mapRenderer,
  type ChartDatum,
  type ChartMapProjection,
  type ChartMapVariant,
  type ChartTopology,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioChartBase } from "./chart-base.js";

/**
 * Values across places: each area filled by its value (a choropleth), a
 * bubble sized by it at each place, a great-circle route between two places,
 * or an arrow at each place, on a flat map or a globe the reader turns. The
 * table lists every row. `<figure uioMapChart …>`.
 */
@Component({
  selector: "figure[uioMapChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioMapChart extends UioChartBase {
  protected readonly kind = "map" as const;
  protected readonly renderer = mapRenderer;
  /**
   * The shapes, as TopoJSON: `worldCountries` or `usStates` from
   * `@ui-organized/charts-core/maps`, or any topology of your own. Required,
   * so no map data reaches a page that doesn't draw one.
   */
  readonly topology = input.required<ChartTopology>();
  /** Which of the topology's objects to draw (`"countries"`, `"land"`, `"states"`). Default: its first. */
  readonly object = input<string | undefined>(undefined);
  /** One row per area, place or route. */
  readonly data = input.required<readonly ChartDatum[]>();
  /**
   * What the map draws. `choropleth` (the default) fills each area by its
   * value; `bubble` sizes a circle at each place; `routes` draws a
   * great-circle arc between two places; `vectors` points an arrow at each
   * place.
   */
  readonly variant = input<ChartMapVariant | undefined>(undefined);
  /**
   * How the sphere is laid flat: `equalEarth` (the default), `mercator`,
   * `albersUsa` for the United States, or `globe`, which the reader turns by
   * dragging, by Shift and the arrow keys, or by stepping to a value.
   */
  readonly projection = input<ChartMapProjection | undefined>(undefined);
  /** `[longitude, latitude]` to centre on. A flat world map takes only the longitude. */
  readonly center = input<readonly [number, number] | undefined>(undefined);
  /** Lines of latitude and longitude every 10°, on a whole-world projection. Default true. */
  readonly graticule = input<boolean | undefined>(undefined);
  /** The field naming each row: its area on a choropleth, its place on a bubble or vector map. */
  readonly index = input<string | undefined>(undefined);
  /** What a choropleth's `index` matches on each shape: its `id` (the default), or a property, such as `"name"`. */
  readonly match = input<string | undefined>(undefined);
  /** The field holding each row's value: an area's colour, a bubble's size, a route's width, an arrow's length. */
  readonly value = input.required<string>();
  /** The table's first column header. Default: `index`, or `from` for routes. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** What the table and the readout call the value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** The field holding a bubble's or an arrow's longitude. Default `"lon"`. */
  readonly lon = input<string | undefined>(undefined);
  /** The field holding a bubble's or an arrow's latitude. Default `"lat"`. */
  readonly lat = input<string | undefined>(undefined);
  /** The longitude column's header. Default "Longitude". */
  readonly lonLabel = input<string | undefined>(undefined);
  /** The latitude column's header. Default "Latitude". */
  readonly latLabel = input<string | undefined>(undefined);
  /** The field holding where each arrow points, in degrees clockwise from north. */
  readonly direction = input<string | undefined>(undefined);
  /** What the table and the readout call the direction. Default "Direction". */
  readonly directionLabel = input<string | undefined>(undefined);
  /** The field naming each route's start, a key of `places`. */
  readonly from = input<string | undefined>(undefined);
  /** The field naming each route's end, a key of `places`. */
  readonly to = input<string | undefined>(undefined);
  /** The start's column header. Default: the field. */
  readonly fromLabel = input<string | undefined>(undefined);
  /** The end's column header. Default: the field. */
  readonly toLabel = input<string | undefined>(undefined);
  /** Where each place a route names is, as `[longitude, latitude]`. */
  readonly places = input<Readonly<Record<string, readonly [number, number]>> | undefined>(
    undefined,
  );

  protected readonly model = computed(() =>
    mapChartModel(
      {
        topology: this.topology(),
        object: this.object(),
        data: this.data(),
        variant: this.variant(),
        projection: this.projection(),
        center: this.center(),
        graticule: this.graticule(),
        index: this.index(),
        match: this.match(),
        value: this.value(),
        indexLabel: this.indexLabel(),
        valueLabel: this.valueLabel(),
        lon: this.lon(),
        lat: this.lat(),
        lonLabel: this.lonLabel(),
        latLabel: this.latLabel(),
        direction: this.direction(),
        directionLabel: this.directionLabel(),
        from: this.from(),
        to: this.to(),
        fromLabel: this.fromLabel(),
        toLabel: this.toLabel(),
        places: this.places(),
        legend: this.legend(),
        valueFormat: this.valueFormat(),
        locale: this.resolvedLocale(),
        tooltip: this.tooltip(),
        height: this.height(),
      },
      this.hidden(),
    ),
  );
}
