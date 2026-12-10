/**
 * A map, drawn as a Unovis component of our own.
 *
 * Unovis' TopoJSONMap brings zoom, clustering, flow particles and point
 * donuts with it, and d3-zoom and d3-hierarchy behind them, which a map that
 * shows a value per area doesn't use. `Geo` draws only that: each area of a
 * set of shapes through a d3-geo projection, fitted to the size its
 * SingleContainer gives it, with the globe's outline and a graticule where
 * the projection shows the whole sphere. Like `Radar`, it subclasses
 * `ComponentCore`, so the container sizes it, the Tooltip finds its areas by
 * class, and destroying the container destroys it.
 *
 * The shapes arrive as GeoJSON features, each with the colour its value
 * takes; the renderer works those out (`renderers/map.ts`).
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import {
  geoAlbersUsa,
  geoEqualEarth,
  geoGraticule10,
  geoMercator,
  geoOrthographic,
  geoPath,
  type ExtendedFeature,
  type GeoPermissibleObjects,
  type GeoProjection,
} from "d3-geo";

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

/**
 * How the sphere is laid flat.
 * - `equalEarth`: the whole world, each area at its true size.
 * - `mercator`: the world as web maps show it, fitted to the shapes.
 * - `albersUsa`: the United States, Alaska and Hawaii inset.
 * - `orthographic`: a globe, turned by `rotate`.
 */
export type GeoProjectionName = "equalEarth" | "mercator" | "albersUsa" | "orthographic";

export interface GeoConfigInterface extends ComponentConfigInterface {
  projection?: GeoProjectionName;
  /** Longitude and latitude to turn to the centre, as d3-geo's `rotate` takes them. */
  rotate?: readonly [number, number] | readonly [number, number, number];
  /** Lines of latitude and longitude every 10°, where the projection shows the whole sphere. */
  graticule?: boolean;
  /** Space between the map and the plot's edges, in px. */
  padding?: number;
}

export const GeoDefaultConfig: GeoConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  projection: "equalEarth",
  graticule: true,
  padding: 1,
};

/** The stylesheet's hooks (`styles/custom.css`). */
const S = {
  root: "chart__map",
  sphere: "chart__map-sphere",
  graticule: "chart__map-graticule",
  areas: "chart__map-areas",
  area: "chart__map-area",
} as const;

/**
 * Each projection, and whether it shows the whole sphere. A whole-sphere
 * projection is fitted to the sphere, so the world sits the same way whatever
 * the data covers; the others are fitted to the shapes themselves (a
 * Mercator world fitted to its poles would be infinitely tall).
 */
const PROJECTIONS: Record<
  GeoProjectionName,
  { make: () => GeoProjection; sphere: boolean; rotates: boolean }
> = {
  equalEarth: { make: geoEqualEarth, sphere: true, rotates: true },
  mercator: { make: geoMercator, sphere: false, rotates: true },
  // A composite of three projections: it has no rotation, and nothing
  // outside the United States.
  albersUsa: {
    make: geoAlbersUsa as unknown as () => GeoProjection,
    sphere: false,
    rotates: false,
  },
  orthographic: { make: geoOrthographic, sphere: true, rotates: true },
};

const SPHERE = { type: "Sphere" } as const;

export class Geo extends ComponentCore<GeoArea[], GeoConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = GeoDefaultConfig;

  private readonly sphereGroup;
  private readonly areaGroup;

  constructor(config?: GeoConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // Back to front: the sphere and its graticule, then the areas.
    this.sphereGroup = this.g.append("g");
    this.areaGroup = this.g.append("g").attr("class", S.areas);
  }

  /** The projection, fitted to the size the container gave. */
  private project(areas: readonly GeoArea[]) {
    const { projection: name = "equalEarth", rotate, padding = 1 } = this.config;
    const { make, sphere, rotates } = PROJECTIONS[name];
    const projection = make();
    if (rotate && rotates) projection.rotate(rotate as [number, number, number]);
    const target: GeoPermissibleObjects = sphere
      ? SPHERE
      : { type: "FeatureCollection", features: areas.map((a) => a.feature) };
    const width = Math.max(0, this._width - padding * 2);
    const height = Math.max(0, this._height - padding * 2);
    if (width && height) {
      projection.fitExtent(
        [
          [padding, padding],
          [padding + width, padding + height],
        ],
        target,
      );
    }
    return { projection, sphere };
  }

  override _render(duration = this.config.duration): void {
    super._render(duration);
    const areas: GeoArea[] = this.datamodel.data ?? [];
    const { projection, sphere } = this.project(areas);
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

    const shapes = this.areaGroup
      .selectAll<SVGPathElement, GeoArea>(`.${S.area}`)
      .data(areas, (a) => a.id)
      .join("path")
      .attr("class", S.area)
      // An area the projection can't show (the far side of a globe, a
      // country outside albersUsa) draws nothing.
      .attr("d", (a) => path(a.feature) ?? "");
    smartTransition(shapes, duration).style("fill", (a) => a.colorVar ?? null);
  }
}
