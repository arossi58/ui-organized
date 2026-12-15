/**
 * A map, drawn as a Unovis component of our own.
 *
 * Unovis' TopoJSONMap brings zoom, clustering, flow particles and point
 * donuts with it, and d3-zoom and d3-hierarchy behind them, which none of our
 * maps use. `Geo` draws only what MapChart shows, through a d3-geo projection
 * fitted to the size its SingleContainer gives it:
 *
 * - the sphere's outline and a 10° graticule, where the projection shows the
 *   whole sphere;
 * - the areas of a set of shapes: a choropleth's marks, each filled by its
 *   value, or the land under the other variants' marks;
 * - great-circle routes between places, and the places they join;
 * - bubbles at places, each sized by its value;
 * - arrows at places, each pointing its bearing, its length its magnitude.
 *
 * Like `Radar`, it subclasses `ComponentCore`, so the container sizes it and
 * destroying the container destroys it. It holds no state of its own: where a
 * globe faces is its `center`, which the renderer sets as the reader turns it
 * (`renderers/map.ts`), redrawing at once.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import {
  geoAlbersUsa,
  geoBounds,
  geoDistance,
  geoEqualEarth,
  geoGraticule10,
  geoInterpolate,
  geoMercator,
  geoOrthographic,
  geoPath,
  geoRotation,
  type ExtendedFeature,
  type GeoPermissibleObjects,
  type GeoProjection,
} from "d3-geo";

import type { ChartMapProjection } from "../types.js";

/** A place on the sphere: longitude, then latitude, in degrees. */
export type GeoLonLat = readonly [number, number];

/** One area: a shape, its name, and the colour its value gives it. */
export interface GeoArea {
  /** The shape's id, unique in the set. */
  id: string;
  label: string;
  feature: ExtendedFeature;
  /** Its value; `null` when the data has none for it. */
  value: number | null;
  /** Its fill; none leaves it the stylesheet's no-data fill. */
  colorVar?: string;
}

/** A circle at a place: a bubble, or the end of a route. */
export interface GeoPoint {
  id: string;
  at: GeoLonLat;
  /** In px. */
  radius: number;
  colorVar: string;
}

/** A great-circle arc from one place to another. */
export interface GeoRoute {
  id: string;
  from: GeoLonLat;
  to: GeoLonLat;
  /** Its stroke, in px. */
  width: number;
  colorVar: string;
}

/** An arrow centred on a place. */
export interface GeoVector {
  id: string;
  at: GeoLonLat;
  /** Where it points, in degrees clockwise from north. */
  bearing: number;
  /** Tail to tip, in px. */
  length: number;
  colorVar: string;
}

/** Everything a map draws, back to front. */
export interface GeoMarks {
  areas: GeoArea[];
  routes: GeoRoute[];
  /** The places routes join: drawn, never read. */
  places: GeoPoint[];
  points: GeoPoint[];
  vectors: GeoVector[];
}

/** A mark the pointer and the keyboard read. */
export type GeoMark = GeoArea | GeoPoint | GeoRoute | GeoVector;

export interface GeoConfigInterface extends ComponentConfigInterface {
  projection?: ChartMapProjection;
  /**
   * The place at the centre. A globe turns to face it; a flat world map turns
   * about its axis to put its longitude in the middle. Albers USA ignores it.
   */
  center?: GeoLonLat;
  /** Lines of latitude and longitude every 10°, where the projection shows the whole sphere. */
  graticule?: boolean;
  /** Space between the map and the plot's edges, in px. */
  padding?: number;
  /** The areas are what the map reads (a choropleth), not land under other marks. */
  areaMarks?: boolean;
  /** An arrow's head, in px. */
  headLength?: number;
}

export const GeoDefaultConfig: GeoConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  projection: "equalEarth",
  center: [0, 0],
  graticule: true,
  padding: 1,
  areaMarks: true,
  headLength: 5,
};

/** The stylesheet's hooks (`styles/custom.css`). */
const S = {
  root: "chart__map",
  globe: "chart__map--globe",
  dragging: "chart__map--dragging",
  sphere: "chart__map-sphere",
  graticule: "chart__map-graticule",
  areas: "chart__map-areas",
  area: "chart__map-area",
  land: "chart__map-area--land",
  routes: "chart__map-routes",
  route: "chart__map-route",
  places: "chart__map-places",
  place: "chart__map-place",
  points: "chart__map-points",
  point: "chart__map-point",
  vectors: "chart__map-vectors",
  vector: "chart__map-vector",
} as const;

/**
 * Each projection, whether it shows the whole sphere, and how it turns to its
 * centre. A whole-sphere projection is fitted to the sphere, so the world sits
 * the same way whatever the data covers; the others are fitted to the shapes
 * themselves (a Mercator world fitted to its poles would be infinitely tall).
 * Mercator is fitted to the shapes' latitudes within `MERCATOR_LATITUDES`, and
 * clipped to the plot: fitted to Antarctica's coast, near the pole, a world
 * was drawn at half the plot's width, under a band of ice.
 */
const PROJECTIONS: Record<
  ChartMapProjection,
  { make: () => GeoProjection; sphere: boolean; turns: "none" | "longitude" | "both" }
> = {
  equalEarth: { make: geoEqualEarth, sphere: true, turns: "longitude" },
  mercator: { make: geoMercator, sphere: false, turns: "longitude" },
  // A composite of three projections: it has no rotation, and nothing
  // outside the United States.
  albersUsa: {
    make: geoAlbersUsa as unknown as () => GeoProjection,
    sphere: false,
    turns: "none",
  },
  globe: { make: geoOrthographic, sphere: true, turns: "both" },
};

const SPHERE = { type: "Sphere" } as const;
/**
 * The latitudes a Mercator map is fitted to, at most: from just past Cape Horn
 * to the north of Greenland. Shapes beyond them are cut at the plot's edge.
 */
const MERCATOR_LATITUDES = [-56, 84] as const;
const RADIANS = Math.PI / 180;
/** Points along a route, for finding the one nearest the pointer. */
const ROUTE_SAMPLES = 48;

/** Two decimals, so a coordinate is the same string in every browser. */
const round = (n: number) => Math.round(n * 100) / 100;

/** The place `distance` degrees from `at` along `bearing` (degrees clockwise from north). */
function destination(at: GeoLonLat, bearing: number, distance: number): [number, number] {
  const [lon, lat] = [at[0] * RADIANS, at[1] * RADIANS];
  const theta = bearing * RADIANS;
  const delta = distance * RADIANS;
  const lat2 = Math.asin(
    Math.sin(lat) * Math.cos(delta) + Math.cos(lat) * Math.sin(delta) * Math.cos(theta),
  );
  const lon2 =
    lon +
    Math.atan2(
      Math.sin(theta) * Math.sin(delta) * Math.cos(lat),
      Math.cos(delta) - Math.sin(lat) * Math.sin(lat2),
    );
  return [lon2 / RADIANS, lat2 / RADIANS];
}

/** How far `p` is from the segment `a`–`b`, in px. */
function segmentDistance(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length
    ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length))
    : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

const EMPTY: GeoMarks = { areas: [], routes: [], places: [], points: [], vectors: [] };

export class Geo extends ComponentCore<GeoMarks, GeoConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = GeoDefaultConfig;

  private readonly sphereGroup;
  private readonly areaGroup;
  private readonly routeGroup;
  private readonly placeGroup;
  private readonly pointGroup;
  private readonly vectorGroup;
  /** The projection the last draw used, fitted to the plot. */
  private projection: GeoProjection | null = null;
  /** Each drawn route's path on screen, for the pointer; a break where it passes behind a globe. */
  private routeLines = new Map<GeoRoute, [number, number][][]>();

  constructor(config?: GeoConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // Back to front: the sphere and its graticule, the areas, then the marks.
    this.sphereGroup = this.g.append("g");
    this.areaGroup = this.g.append("g").attr("class", S.areas);
    this.routeGroup = this.g.append("g").attr("class", S.routes);
    this.placeGroup = this.g.append("g").attr("class", S.places);
    this.pointGroup = this.g.append("g").attr("class", S.points);
    this.vectorGroup = this.g.append("g").attr("class", S.vectors);
  }

  /** The projection, turned to the centre and fitted to the size the container gave. */
  private project(areas: readonly GeoArea[]): GeoProjection {
    const { projection: name = "equalEarth", center = [0, 0], padding = 1 } = this.config;
    const { make, sphere, turns } = PROJECTIONS[name];
    const projection = make();
    if (turns === "both") projection.rotate([-center[0], -center[1]]);
    else if (turns === "longitude") projection.rotate([-center[0], 0]);
    const target: GeoPermissibleObjects = sphere
      ? SPHERE
      : { type: "FeatureCollection", features: areas.map((a) => a.feature) };
    const width = Math.max(0, this._width - padding * 2);
    const height = Math.max(0, this._height - padding * 2);
    if (width && height) {
      const extent: [[number, number], [number, number]] = [
        [padding, padding],
        [padding + width, padding + height],
      ];
      projection.fitExtent(extent, target);
      if (name === "mercator") fitLatitudes(projection, target, extent, this._width, this._height);
    }
    return projection;
  }

  /** Whether the projection shows the place: a globe hides its far side, Albers USA the world beyond. */
  private shows(at: GeoLonLat): boolean {
    if (this.config.projection !== "globe") return true;
    const center = this.config.center ?? [0, 0];
    return geoDistance(at as [number, number], center as [number, number]) < Math.PI / 2 - 1e-6;
  }

  /** A place on the plot, or null where the projection doesn't show it. */
  locate(at: GeoLonLat): [number, number] | null {
    const projection = this.projection;
    if (!projection || !this.shows(at)) return null;
    const xy = projection(at as [number, number]);
    return xy && Number.isFinite(xy[0]) && Number.isFinite(xy[1]) ? [xy[0], xy[1]] : null;
  }

  /** The place under a point of the plot, or null off the map. */
  invert(x: number, y: number): GeoLonLat | null {
    const lonLat = this.projection?.invert?.([x, y]);
    return lonLat && Number.isFinite(lonLat[0]) && Number.isFinite(lonLat[1]) ? lonLat : null;
  }

  /** Mark the map as being dragged round, for the stylesheet's cursor. */
  setDragging(on: boolean): void {
    this.g.classed(S.dragging, on);
  }

  /** The globe's radius on the plot, in px: how far a drag turns it. */
  get scale(): number {
    return this.projection?.scale() ?? 1;
  }

  /** A client position in the plot's coordinates. */
  toPlot(clientX: number, clientY: number): [number, number] | undefined {
    const ctm = (this.g.node() as SVGGElement | null)?.getScreenCTM();
    if (!ctm) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [at.x, at.y];
  }

  /**
   * The bubble, arrow or route the pointer reads at a client position: the
   * topmost bubble it is over, else the nearest mark within `reach` px.
   */
  markAt(
    clientX: number,
    clientY: number,
    reach: number,
  ): GeoPoint | GeoVector | GeoRoute | undefined {
    const at = this.toPlot(clientX, clientY);
    if (!at) return undefined;
    const marks = this.datamodel.data ?? EMPTY;
    let over: GeoPoint | undefined;
    let near: GeoPoint | GeoVector | GeoRoute | undefined;
    let nearDistance = reach;
    const consider = (mark: GeoPoint | GeoVector | GeoRoute, distance: number) => {
      if (distance < nearDistance) {
        near = mark;
        nearDistance = distance;
      }
    };
    for (const point of marks.points) {
      const xy = this.locate(point.at);
      if (!xy) continue;
      const edge = Math.hypot(xy[0] - at[0], xy[1] - at[1]) - point.radius;
      // Later bubbles are drawn over earlier ones: the last under the pointer is the one seen.
      if (edge <= 0) over = point;
      else consider(point, edge);
    }
    for (const vector of marks.vectors) {
      const ends = this.arrowEnds(vector);
      if (ends) consider(vector, segmentDistance(at, ends[0], ends[1]));
    }
    for (const route of marks.routes) {
      for (const line of this.routeLines.get(route) ?? []) {
        for (let i = 1; i < line.length; i++)
          consider(route, segmentDistance(at, line[i - 1]!, line[i]!));
      }
    }
    return over ?? near;
  }

  /** The element drawing a mark, found by the datum d3 bound to it. */
  elementOf(mark: GeoMark): SVGElement | undefined {
    for (const group of [this.areaGroup, this.routeGroup, this.pointGroup, this.vectorGroup]) {
      const found = group
        .selectAll<SVGElement, GeoMark>("*")
        .filter((d) => d === mark)
        .node();
      if (found) return found;
    }
    return undefined;
  }

  /** An arrow's tail and tip on the plot, or null where its place isn't shown. */
  private arrowEnds(vector: GeoVector): [[number, number], [number, number]] | null {
    const at = this.locate(vector.at);
    const ahead = this.projection?.(destination(vector.at, vector.bearing, 0.5));
    if (!at || !ahead) return null;
    let dx = ahead[0] - at[0];
    let dy = ahead[1] - at[1];
    const norm = Math.hypot(dx, dy);
    if (!norm) return null;
    dx /= norm;
    dy /= norm;
    const half = vector.length / 2;
    return [
      [at[0] - dx * half, at[1] - dy * half],
      [at[0] + dx * half, at[1] + dy * half],
    ];
  }

  /** An arrow: its shaft, then its head, two strokes back from the tip. */
  private arrowPath(vector: GeoVector): string {
    const ends = this.arrowEnds(vector);
    if (!ends) return "";
    const [tail, tip] = ends;
    const angle = Math.atan2(tip[1] - tail[1], tip[0] - tail[0]);
    const head = Math.min(this.config.headLength ?? 5, vector.length / 2);
    const wing = (side: number): [number, number] => {
      const a = angle + Math.PI + side * (Math.PI / 6);
      return [tip[0] + Math.cos(a) * head, tip[1] + Math.sin(a) * head];
    };
    const pt = (p: [number, number]) => `${round(p[0])},${round(p[1])}`;
    return `M${pt(tail)}L${pt(tip)}M${pt(wing(-1))}L${pt(tip)}L${pt(wing(1))}`;
  }

  /**
   * A route's arc on screen, split where the drawn arc is: behind a globe, and
   * on a flat map at the meridian opposite its centre, where the map is cut.
   * Unsplit, a route over the Pacific would join its ends straight across the
   * whole map, and the pointer would read it over the Atlantic.
   */
  private routeLine(route: GeoRoute): [number, number][][] {
    const along = geoInterpolate(route.from as [number, number], route.to as [number, number]);
    // Albers USA, a composite, has no rotation.
    const rotate = this.projection?.rotate ? geoRotation(this.projection.rotate()) : null;
    const lines: [number, number][][] = [];
    let line: [number, number][] = [];
    let lastLon: number | null = null;
    for (let i = 0; i <= ROUTE_SAMPLES; i++) {
      const at = along(i / ROUTE_SAMPLES);
      const xy = this.locate(at);
      const lon = rotate ? rotate(at)[0] : null;
      const cut = lon !== null && lastLon !== null && Math.abs(lon - lastLon) > 180;
      lastLon = lon;
      if (xy && !cut) {
        line.push(xy);
        continue;
      }
      if (line.length) lines.push(line);
      line = xy ? [xy] : [];
    }
    if (line.length) lines.push(line);
    return lines;
  }

  override _render(duration = this.config.duration): void {
    super._render(duration);
    const marks: GeoMarks = this.datamodel.data ?? EMPTY;
    const projection = this.project(marks.areas);
    this.projection = projection;
    const sphere = PROJECTIONS[this.config.projection ?? "equalEarth"].sphere;
    this.g.classed(S.globe, this.config.projection === "globe");
    // Rounded to 0.01px, so a path is the same string in every browser.
    const path = geoPath(projection).digits(2);

    const backdrop = sphere
      ? [
          { key: "sphere", className: S.sphere, d: path(SPHERE) ?? "" },
          ...(this.config.graticule
            ? [{ key: "graticule", className: S.graticule, d: path(geoGraticule10()) ?? "" }]
            : []),
        ]
      : [];
    this.sphereGroup
      .selectAll<SVGPathElement, (typeof backdrop)[number]>("path")
      .data(backdrop, (b) => b.key)
      .join("path")
      .attr("class", (b) => b.className)
      .attr("d", (b) => b.d);

    const areaClass = this.config.areaMarks ? S.area : `${S.area} ${S.land}`;
    const areas = this.areaGroup
      .selectAll<SVGPathElement, GeoArea>("path")
      .data(marks.areas, (a) => a.id)
      .join("path")
      .attr("class", areaClass)
      // An area the projection can't show (the far side of a globe, a
      // country outside albersUsa) draws nothing.
      .attr("d", (a) => path(a.feature) ?? "");
    smartTransition(areas, duration).style("fill", (a) => a.colorVar ?? null);

    this.routeLines = new Map(marks.routes.map((r) => [r, this.routeLine(r)]));
    const routes = this.routeGroup
      .selectAll<SVGPathElement, GeoRoute>("path")
      .data(marks.routes, (r) => r.id)
      .join("path")
      .attr("class", S.route)
      // A LineString between two places is drawn along the great circle.
      .attr("d", (r) => path({ type: "LineString", coordinates: [[...r.from], [...r.to]] }) ?? "")
      .style("stroke", (r) => r.colorVar);
    smartTransition(routes, duration).style("stroke-width", (r) => `${r.width}px`);

    const layers = [
      [this.placeGroup, marks.places, S.place],
      [this.pointGroup, marks.points, S.point],
    ] as const;
    for (const [group, points, className] of layers) {
      const drawn = group
        .selectAll<SVGCircleElement, GeoPoint>("circle")
        .data(points, (p) => p.id)
        .join("circle")
        .attr("class", className)
        .style("fill", (p) => p.colorVar)
        // A place on the far side of a globe isn't drawn.
        .attr("display", (p) => (this.locate(p.at) ? null : "none"))
        .attr("cx", (p) => round(this.locate(p.at)?.[0] ?? 0))
        .attr("cy", (p) => round(this.locate(p.at)?.[1] ?? 0));
      smartTransition(drawn, duration).attr("r", (p) => p.radius);
    }

    this.vectorGroup
      .selectAll<SVGPathElement, GeoVector>("path")
      .data(marks.vectors, (v) => v.id)
      .join("path")
      .attr("class", S.vector)
      .attr("d", (v) => this.arrowPath(v))
      .style("stroke", (v) => v.colorVar);
  }
}

/**
 * Refits a Mercator projection, already fitted to `target`, to the shapes'
 * latitudes within `MERCATOR_LATITUDES`, and clips it to the plot. The shapes'
 * width is kept: Mercator's x depends on longitude alone, its y on latitude.
 * Shapes all beyond those latitudes keep the plain fit.
 */
function fitLatitudes(
  projection: GeoProjection,
  target: GeoPermissibleObjects,
  [[x0, y0], [x1, y1]]: [[number, number], [number, number]],
  plotWidth: number,
  plotHeight: number,
) {
  const [[, south], [, north]] = geoBounds(target as ExtendedFeature);
  const top = Math.min(north, MERCATOR_LATITUDES[1]);
  const bottom = Math.max(south, MERCATOR_LATITUDES[0]);
  if (!(top > bottom) || (top === north && bottom === south)) return;
  const [[left], [right]] = geoPath(projection).bounds(target);
  const yTop = projection([0, top])?.[1];
  const yBottom = projection([0, bottom])?.[1];
  if (yTop === undefined || yBottom === undefined || !(right > left) || !(yBottom > yTop)) return;
  const k = Math.min((x1 - x0) / (right - left), (y1 - y0) / (yBottom - yTop));
  const [tx, ty] = projection.translate();
  // Scale about the fitted box's centre, then move that centre to the plot's.
  const cx = (left + right) / 2;
  const cy = (yTop + yBottom) / 2;
  projection
    .scale(projection.scale() * k)
    .translate([(x0 + x1) / 2 + (tx - cx) * k, (y0 + y1) / 2 + (ty - cy) * k])
    .clipExtent([
      [0, 0],
      [plotWidth, plotHeight],
    ]);
}
