/**
 * Maps: one SingleContainer holding our own Geo (`custom/geo.ts`).
 *
 * Every variant draws the shapes of a TopoJSON topology. A choropleth fills
 * each area by its value; the others draw the shapes as land under their own
 * marks: a bubble per place, a great-circle route between two places, or an
 * arrow per place.
 *
 * A choropleth's rows name their areas; each is matched to a shape by the
 * shape's id, or by a property of it. A shape no row names is drawn in the
 * no-data fill, so the map stays whole; a row that names no shape is left off
 * the map (the table, which holds every row, still lists it). Bubbles and
 * arrows are placed by a longitude and a latitude field; routes join two
 * places named in `places`.
 *
 * The pointer reads the area under it, or the bubble, arrow or route nearest
 * it. The keyboard steps through every drawn row in the table's order. A
 * globe turns as the reader drags it, turns to face each step the keyboard
 * takes, turns 15° for each Shift+arrow, and turns to face a spot on its
 * surface clicked away from any mark. The plain arrow keys only ever step.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { geoArea, geoCentroid, geoInterpolate } from "d3-geo";
import type { ExtendedFeature } from "d3-geo";
import { feature } from "topojson-client";

import {
  Geo,
  type GeoArea,
  type GeoLonLat,
  type GeoMark,
  type GeoMarks,
  type GeoPoint,
  type GeoRoute,
  type GeoVector,
} from "../custom/geo.js";
import { CHART_CLASS } from "../frame.js";
import { formatValue } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartPoint, ChartRenderer } from "../renderer.js";
import { chartColorVar, toNumber } from "../series.js";
import { scaleColorVar, scaleDomain, type ChartScaleKind } from "../scales.js";
import { cached } from "../stats/memo.js";
import type {
  ChartDatum,
  ChartLegendShape,
  ChartMapProjection,
  ChartMapVariant,
  ChartTopology,
} from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { boundDatum, markActive } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

export interface MapChartSpec extends ChartSpecBase {
  kind: "map";
  /** The shapes, as TopoJSON (world-atlas' and us-atlas' files are). */
  topology: ChartTopology;
  /** Which of the topology's objects to draw. By default its first. */
  object?: string;
  /** What the map draws. Default `"choropleth"`. */
  variant?: ChartMapVariant;
  /** How the sphere is laid flat. Default `"equalEarth"`. */
  projection?: ChartMapProjection;
  /** `[longitude, latitude]` at the centre; a flat world map takes only the longitude. */
  center?: readonly [number, number];
  /** Lines of latitude and longitude, where the projection shows the whole sphere. On by default. */
  graticule?: boolean;
  /** The row field naming each row: its area on a choropleth, its place on a bubble or vector map. */
  index?: string;
  /** What a choropleth's index matches on each shape: its `id` (the default), or a property's name. */
  match?: string;
  /** The row field holding each row's value: a choropleth's fill, a bubble's size, a route's width, an arrow's length. */
  value: string;
  /** The value's name in the readout. By default the field's. */
  valueLabel?: string;
  /** The row fields holding a bubble's or an arrow's longitude and latitude. Default `"lon"` and `"lat"`. */
  lon?: string;
  lat?: string;
  /** The row field holding where an arrow points, in degrees clockwise from north. */
  direction?: string;
  /** The direction's name in the readout. Default `"Direction"`. */
  directionLabel?: string;
  /** The row fields naming a route's two ends, each a key of `places`. */
  from?: string;
  to?: string;
  /** Where each place a route names is: `[longitude, latitude]`. */
  places?: Readonly<Record<string, readonly [number, number]>>;
}

/** What a map calls the fields it adds, in the readout and the table. */
export const MAP_LABELS = {
  lon: "Longitude",
  lat: "Latitude",
  direction: "Direction",
} as const;

/** Every mark's colour but a choropleth's: the first palette slot. */
export const MAP_COLOR = chartColorVar(1);

/** How far a step on the keyboard, or Shift+arrow, turns a globe, in degrees. */
const TURN_STEP = 15;
/** How far the pointer moves before a press on a globe is a drag, in px. */
const DRAG_SLOP = 3;
/** The longest arrow, and the widest and narrowest routes, in px. */
const ARROW_MAX = 24;
const ARROW_MIN = 4;
const ROUTE_MIN = 1.5;
const ROUTE_MAX = 6;

/** topojson-client's own idea of a topology, which `ChartTopology` stands in for publicly. */
type Topology = Parameters<typeof feature>[0];

/** A topology object's shapes as GeoJSON, worked out once per topology. */
export function shapesOf(topology: ChartTopology, object: string): ExtendedFeature[] {
  return cached(topology, `shapes:${object}`, () => {
    const t = topology as unknown as Topology;
    if (!(object in t.objects)) return [];
    const collection = feature(t, t.objects[object]!);
    return ("features" in collection ? collection.features : [collection]) as ExtendedFeature[];
  });
}

/** The topology object a spec draws: the one it names, or the first. */
export const objectOf = (spec: Pick<MapChartSpec, "topology" | "object">) =>
  spec.object ?? Object.keys(spec.topology.objects)[0] ?? "";

/** What a row of a map's data is, worked out once for the table, the readout and the marks. */
export interface MapItem {
  /** Its row, and the row's place in the data: the table's row. */
  row: ChartDatum;
  position: number;
  /** What the readout calls it: its area, its place, or its route's two ends. */
  title: string;
  value: number | null;
  /** A choropleth row's shape key, when it names a shape. */
  area?: string;
  /** A bubble's or an arrow's place. */
  at?: GeoLonLat | null;
  /** A route's ends, by name and by place. */
  fromName?: string;
  toName?: string;
  from?: GeoLonLat | null;
  to?: GeoLonLat | null;
  /** An arrow's bearing, in degrees clockwise from north. */
  bearing?: number | null;
  /** It is drawn, so it is a step: it has a value and somewhere to be. */
  drawn: boolean;
}

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));

/** A longitude or latitude as the table writes it: up to two decimals. */
export function degreesText(value: number | null | undefined, locale?: string): string {
  return formatValue(value, { maximumFractionDigits: 2 }, locale);
}

/** A bearing as the readout and the table write it: "45°". */
export function bearingText(value: number | null | undefined, locale?: string): string {
  const formatted = formatValue(value, { maximumFractionDigits: 0 }, locale);
  return formatted === "–" ? formatted : `${formatted}°`;
}

/** Each row of a map's data: its name, its value, and where it is drawn. */
export function mapItems(spec: Omit<MapChartSpec, "kind" | "height">): MapItem[] {
  const variant = spec.variant ?? "choropleth";
  const { data, locale } = spec;
  const valueOf = (row: ChartDatum) => toNumber(row[spec.value]);

  if (variant === "choropleth") {
    const shapes = shapesOf(spec.topology, objectOf(spec));
    const names = new Map<string, string>();
    for (const shape of shapes) {
      const key = shapeKey(shape, spec.match);
      if (!names.has(key)) names.set(key, text(shape.properties?.name) || key);
    }
    const seen = new Set<string>();
    return data.map((row, position) => {
      const key = text(spec.index === undefined ? undefined : row[spec.index]);
      const value = valueOf(row);
      // The first row for an area is the one drawn.
      const first = !seen.has(key);
      seen.add(key);
      const matched = names.has(key);
      return {
        row,
        position,
        title: names.get(key) ?? key,
        value,
        area: matched ? key : undefined,
        drawn: matched && first && value !== null,
      };
    });
  }

  if (variant === "routes") {
    const places = spec.places ?? {};
    const placeOf = (name: string): GeoLonLat | null => {
      const at = Object.prototype.hasOwnProperty.call(places, name) ? places[name] : undefined;
      return at && Number.isFinite(at[0]) && Number.isFinite(at[1]) ? at : null;
    };
    return data.map((row, position) => {
      const fromName = text(spec.from === undefined ? undefined : row[spec.from]);
      const toName = text(spec.to === undefined ? undefined : row[spec.to]);
      const from = placeOf(fromName);
      const to = placeOf(toName);
      const value = valueOf(row);
      return {
        row,
        position,
        title: `${fromName} → ${toName}`,
        value,
        fromName,
        toName,
        from,
        to,
        drawn: from !== null && to !== null && value !== null,
      };
    });
  }

  // Bubbles and arrows: a place per row.
  const lonKey = spec.lon ?? "lon";
  const latKey = spec.lat ?? "lat";
  return data.map((row, position) => {
    const lon = toNumber(row[lonKey]);
    const lat = toNumber(row[latKey]);
    const at: GeoLonLat | null = lon !== null && lat !== null ? [lon, lat] : null;
    const value = valueOf(row);
    const bearing =
      variant === "vectors" && spec.direction !== undefined ? toNumber(row[spec.direction]) : null;
    const name = spec.index === undefined ? "" : text(row[spec.index]);
    return {
      row,
      position,
      title: name || `${degreesText(lat, locale)}, ${degreesText(lon, locale)}`,
      value,
      at,
      bearing,
      drawn: at !== null && value !== null && (variant !== "vectors" || bearing !== null),
    };
  });
}

/** What a shape is matched by: its id, or a property. */
function shapeKey(shape: ExtendedFeature, match: string | undefined): string {
  return text(match ? shape.properties?.[match] : shape.id);
}

/**
 * A choropleth's graded scale: equal steps of the sequential scale from the
 * least value drawn to the most, or, where the values run both sides of 0, the
 * diverging scale about 0, which takes its grey middle step. The areas and the
 * frame's scale legend both quantise through it, so they agree.
 */
export interface MapScale {
  kind: ChartScaleKind;
  domain: [number, number];
}

export function mapScale(values: readonly number[]): MapScale {
  const [low, high] = scaleDomain("sequential", values);
  const kind: ChartScaleKind = low < 0 && high > 0 ? "diverging" : "sequential";
  return { kind, domain: kind === "sequential" ? [low, high] : scaleDomain(kind, values) };
}

/** Where a globe turns to show an area: the middle of its largest part, so France faces, not the sea off it. */
function focusOf(shape: ExtendedFeature): GeoLonLat {
  const geometry = shape.geometry;
  if (geometry?.type === "MultiPolygon") {
    let best: GeoLonLat = geoCentroid(shape);
    let size = -1;
    for (const coordinates of geometry.coordinates) {
      const part = { type: "Polygon", coordinates } as const;
      const area = geoArea(part);
      if (area > size) {
        size = area;
        best = geoCentroid(part);
      }
    }
    return best;
  }
  return geoCentroid(shape);
}

/** Draws `map` specs. */
export const mapRenderer: ChartRenderer<MapChartSpec> = {
  structureOf: () => "map",
  create: createMap,
};

/** One thing the readout can show: a drawn row, or an area the data says nothing about. */
interface MapReading {
  title: string;
  rows: ReadoutRow[];
  /** Where a globe turns to show it. */
  focus: GeoLonLat | null;
}

function buildMap(spec: MapChartSpec) {
  const variant = spec.variant ?? "choropleth";
  const items = mapItems(spec);
  const shapes = shapesOf(spec.topology, objectOf(spec));
  const valueLabel = spec.valueLabel ?? spec.value;
  const valueText = (v: number | null) => formatValue(v, spec.valueFormat, spec.locale);
  const drawn = items.filter((item) => item.drawn);
  const values = drawn.map((item) => item.value as number);
  const scale = mapScale(values);
  const largest = Math.max(0, ...values.map(Math.abs));
  const share = (v: number) => (largest > 0 ? Math.max(0, v) / largest : 0);

  const marks: GeoMarks = { areas: [], routes: [], places: [], points: [], vectors: [] };
  /** Each drawn mark's row, and each step's mark, in the table's order. */
  const itemOf = new Map<GeoMark, MapItem>();
  const steps: GeoMark[] = [];
  const keyShape: ChartLegendShape =
    variant === "bubble" ? "point" : variant === "choropleth" ? "rect" : "line";

  if (variant === "choropleth") {
    const byKey = new Map(drawn.map((item) => [item.area!, item]));
    const areaOf = new Map<string, GeoArea>();
    marks.areas = shapes.map((shape, i) => {
      const key = shapeKey(shape, spec.match);
      const item = byKey.get(key);
      const area: GeoArea = {
        // Unique even where a topology repeats or leaves out ids.
        id: `${key}#${i}`,
        label: text(shape.properties?.name) || key,
        feature: shape,
        value: item?.value ?? null,
        colorVar: item ? scaleColorVar(scale.kind, item.value as number, scale.domain) : undefined,
      };
      if (item && !areaOf.has(key)) {
        areaOf.set(key, area);
        itemOf.set(area, item);
      }
      return area;
    });
    for (const item of drawn) steps.push(areaOf.get(item.area!)!);
  } else {
    // The land under the marks: every shape, unread.
    marks.areas = shapes.map((shape, i) => ({
      id: `${shapeKey(shape, undefined)}#${i}`,
      label: "",
      feature: shape,
      value: null,
    }));
    for (const item of drawn) {
      const id = `${item.position}`;
      const v = item.value as number;
      let mark: GeoPoint | GeoRoute | GeoVector;
      if (variant === "bubble") {
        // A bubble's area, not its width, is in proportion to its value.
        const diameter = Math.max(
          CHART_MARKS.bubbleMinSize,
          CHART_MARKS.bubbleMaxSize * Math.sqrt(share(v)),
        );
        mark = { id, at: item.at!, radius: diameter / 2, colorVar: MAP_COLOR };
        marks.points.push(mark);
      } else if (variant === "routes") {
        mark = {
          id,
          from: item.from!,
          to: item.to!,
          width: ROUTE_MIN + (ROUTE_MAX - ROUTE_MIN) * share(v),
          colorVar: MAP_COLOR,
        };
        marks.routes.push(mark);
      } else {
        mark = {
          id,
          at: item.at!,
          bearing: item.bearing!,
          length: Math.max(ARROW_MIN, ARROW_MAX * share(v)),
          colorVar: MAP_COLOR,
        };
        marks.vectors.push(mark);
      }
      itemOf.set(mark, item);
      steps.push(mark);
    }
    // Bubbles largest first, so a small one is never hidden under a large.
    marks.points.sort((a, b) => b.radius - a.radius);
    // Each place a route joins, once.
    const places = new Map<string, GeoLonLat>();
    for (const item of drawn) {
      if (item.from) places.set(item.fromName!, item.from);
      if (item.to) places.set(item.toName!, item.to);
    }
    marks.places = [...places].map(([name, at]) => ({
      id: name,
      at,
      radius: CHART_MARKS.pointRadius,
      colorVar: MAP_COLOR,
    }));
  }

  const reading = (mark: GeoMark): MapReading => {
    const item = itemOf.get(mark);
    if (!item) {
      // An area with no row: named, with no value.
      const area = mark as GeoArea;
      return {
        title: area.label,
        rows: [
          {
            label: valueLabel,
            value: valueText(null),
            colorVar: "var(--color-chart-grid)",
            shape: "rect",
          },
        ],
        focus: focusOf(area.feature),
      };
    }
    const rows: ReadoutRow[] = [
      {
        label: valueLabel,
        value: valueText(item.value),
        colorVar: "colorVar" in mark && mark.colorVar ? mark.colorVar : MAP_COLOR,
        shape: keyShape,
      },
    ];
    if (variant === "vectors")
      rows.push({
        label: spec.directionLabel ?? MAP_LABELS.direction,
        value: bearingText(item.bearing, spec.locale),
        colorVar: "transparent",
        shape: "rect",
      });
    const focus =
      variant === "choropleth"
        ? focusOf((mark as GeoArea).feature)
        : variant === "routes"
          ? geoInterpolate(item.from as [number, number], item.to as [number, number])(0.5)
          : (item.at ?? null);
    return { title: item.title, rows, focus };
  };

  return {
    variant,
    marks,
    steps,
    itemOf,
    reading,
    tooltip: spec.tooltip ?? true,
    geo: {
      projection: spec.projection ?? "equalEarth",
      graticule: spec.graticule ?? true,
      areaMarks: variant === "choropleth",
    },
  };
}

type MapBuild = ReturnType<typeof buildMap>;

/** The centre a spec asks for. */
const centerOf = (spec: MapChartSpec): GeoLonLat => [spec.center?.[0] ?? 0, spec.center?.[1] ?? 0];
const sameCenter = (a: MapChartSpec, b: MapChartSpec) =>
  a.center?.[0] === b.center?.[0] && a.center?.[1] === b.center?.[1];
/** A longitude in [-180, 180), and a latitude no further than a pole. */
const wrap = (c: GeoLonLat): GeoLonLat => [
  ((((c[0] + 180) % 360) + 360) % 360) - 180,
  Math.max(-90, Math.min(90, c[1])),
];

const TURN_KEYS: Record<string, GeoLonLat> = {
  ArrowLeft: [-TURN_STEP, 0],
  ArrowRight: [TURN_STEP, 0],
  ArrowUp: [0, TURN_STEP],
  ArrowDown: [0, -TURN_STEP],
};

function createMap(element: HTMLElement, first: MapChartSpec): ChartInstance<MapChartSpec> {
  const doc = element.ownerDocument;
  const win = doc.defaultView;
  let spec = first;
  let build: MapBuild = buildMap(first);
  /** Where a globe faces: the spec's centre until the reader turns it. */
  let center = centerOf(first);
  const geoConfig = () => ({ ...build.geo, center });
  const geo = new Geo(geoConfig());
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<GeoMarks>(
      element,
      { height: first.height, ...FIRST_FRAME, component: geo, tooltip } as never,
      build.marks,
    ),
  );
  const isGlobe = () => build.geo.projection === "globe";

  // The step the keyboard or a pin is showing, which hover leaves alone, and
  // the mark the pointer is reading.
  let shown: number | undefined;
  let hovered: GeoMark | undefined;
  // The bubble picked out is lifted over its neighbours, and put back after.
  let lowered: (() => void) | undefined;
  const pick = (el: Element | undefined) => {
    lowered?.();
    lowered = undefined;
    markActive(element, el ?? null);
    const parent = el?.parentNode;
    if (!el || !parent || build.variant !== "bubble") return;
    const next = el.nextSibling;
    parent.appendChild(el);
    lowered = () => {
      if (el.parentNode === parent && next?.parentNode === parent) parent.insertBefore(el, next);
    };
  };
  const readout = (mark: GeoMark) => {
    const { title, rows } = build.reading(mark);
    return readoutElement(doc, title, rows);
  };
  /** Whether a mark is on the plot: a globe draws nothing for its far side. */
  const onPlot = (el: Element | undefined): el is SVGElement =>
    !!el && el.getAttribute("display") !== "none" && el.getAttribute("d") !== "";
  /** Hold the shown step's readout by its mark, wherever the globe has turned it. */
  const holdShown = () => {
    if (shown === undefined || !tooltip) return;
    const mark = build.steps[shown];
    const el = mark && geo.elementOf(mark);
    if (mark && onPlot(el)) {
      tooltip.hold(readout(mark), el);
      // A globe redraws its marks as it turns, which drops the mark's class.
      if (!el.classList.contains(CHART_CLASS.activeMark)) pick(el);
    } else tooltip.release();
  };

  // ── Turning a globe ──────────────────────────────────────────────────
  let frame = 0;
  /** Where a turn under way is heading, so a key pressed mid-turn adds to it. */
  let aim: GeoLonLat | undefined;
  const draw = (next: GeoLonLat) => {
    center = wrap(next);
    geo.setConfig(geoConfig() as never);
    part(geo).render(0);
  };
  const stopTurning = () => {
    if (frame) win?.cancelAnimationFrame?.(frame);
    frame = 0;
    aim = undefined;
  };
  /** Turn to `target` over `ms`, the shorter way round, then `done`. */
  const turn = (to: GeoLonLat, ms: number, done?: () => void) => {
    stopTurning();
    const target = wrap(to);
    const raf = win?.requestAnimationFrame?.bind(win);
    if (!ms || !raf) {
      draw(target);
      done?.();
      return;
    }
    aim = target;
    const from = center;
    const dLon = ((((target[0] - from[0] + 180) % 360) + 360) % 360) - 180;
    const dLat = target[1] - from[1];
    const start = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / ms);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      draw([from[0] + dLon * eased, from[1] + dLat * eased]);
      if (t < 1) frame = raf(tick);
      else {
        frame = 0;
        aim = undefined;
        done?.();
      }
    };
    frame = raf(tick);
  };

  // ── The pointer ──────────────────────────────────────────────────────
  const hoverAt = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    let mark: GeoMark | undefined;
    if (build.variant === "choropleth") {
      const target = event.target instanceof Element ? event.target : null;
      const area = target?.closest(`.${Geo.selectors.area}`);
      mark = area ? (boundDatum(area) as GeoArea | undefined) : undefined;
    } else {
      mark = geo.markAt(event.clientX, event.clientY, CHART_MARKS.pointHitRadius);
    }
    if (!mark) {
      if (hovered) {
        hovered = undefined;
        tooltip.hide();
        pick(undefined);
      }
      return;
    }
    const el = geo.elementOf(mark);
    if (mark !== hovered) {
      hovered = mark;
      tooltip.render(readout(mark));
      pick(el);
    }
    if (build.variant === "choropleth") {
      // An area can be a continent: the readout follows the pointer.
      const box = element.getBoundingClientRect();
      tooltip.place({ x: event.clientX - box.left, y: event.clientY - box.top });
    } else if (el) {
      tooltip.placeByElement(el);
    }
  };
  const leave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    pick(undefined);
  };

  // A drag turns a globe: the spot pressed follows the pointer.
  let drag: { id: number; x: number; y: number; center: GeoLonLat; moved: boolean } | undefined;
  let dragged = false;
  const onPointerDown = (event: PointerEvent) => {
    if (!isGlobe() || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, center, moved: false };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < DRAG_SLOP) return;
      if (!drag.moved) {
        drag.moved = true;
        stopTurning();
        element.setPointerCapture?.(event.pointerId);
        geo.setDragging(true);
        leave();
      }
      const degreesPerPx = 180 / (Math.PI * geo.scale);
      draw([drag.center[0] - dx * degreesPerPx, drag.center[1] + dy * degreesPerPx]);
      holdShown();
      return;
    }
    hoverAt(event);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!drag || drag.id !== event.pointerId) return;
    dragged = drag.moved;
    drag = undefined;
    geo.setDragging(false);
  };
  // A drag ends in a click; it turned the globe, so it pins nothing.
  const onClickCapture = (event: MouseEvent) => {
    if (!dragged) return;
    dragged = false;
    event.stopPropagation();
  };
  // A click on a globe away from every mark turns that spot to face the
  // reader: a way to turn it without dragging.
  const onClick = (event: MouseEvent) => {
    if (!isGlobe() || stepOf(event.target) !== undefined) return;
    if (event.target instanceof Element && event.target.closest(".chart-readout")) return;
    const at = geo.toPlot(event.clientX, event.clientY);
    const spot = at && geo.invert(at[0], at[1]);
    if (spot) turn(spot, duration(), holdShown);
  };
  const stepOf = (target: EventTarget | null, point?: ChartPoint): number | undefined => {
    // Read from the point: a tap moves no pointer first.
    let mark =
      (point && build.variant !== "choropleth"
        ? geo.markAt(point.clientX, point.clientY, CHART_MARKS.pointHitRadius)
        : undefined) ?? hovered;
    if (!mark && target instanceof Element) {
      const el = target.closest(
        `.${Geo.selectors.area}, .${Geo.selectors.point}, .${Geo.selectors.route}, .${Geo.selectors.vector}`,
      );
      mark = el ? (boundDatum(el) as GeoMark | undefined) : undefined;
    }
    const i = mark ? build.steps.indexOf(mark) : -1;
    return i < 0 ? undefined : i;
  };

  // Shift+arrows turn a globe 15°, leaving the plain arrows to step. Caught
  // on the way down to the focus surface, before the step driver sees them.
  const stage = element.closest<HTMLElement>(`.${CHART_CLASS.stage}`);
  const onKeyDown = (event: KeyboardEvent) => {
    const by = TURN_KEYS[event.key];
    const target = event.target;
    if (!by || !event.shiftKey || !isGlobe()) return;
    if (!(target instanceof Element) || !target.classList.contains(CHART_CLASS.focus)) return;
    event.preventDefault();
    event.stopPropagation();
    const from = aim ?? center;
    turn([from[0] + by[0], from[1] + by[1]], duration(), holdShown);
  };

  element.addEventListener("pointerdown", onPointerDown);
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerup", onPointerUp);
  element.addEventListener("pointercancel", onPointerUp);
  element.addEventListener("pointerleave", leave);
  element.addEventListener("click", onClickCapture, true);
  element.addEventListener("click", onClick);
  stage?.addEventListener("keydown", onKeyDown, true);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? build.steps.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const mark = build.steps[i]!;
      const { title, rows, focus } = build.reading(mark);
      pick(geo.elementOf(mark));
      // A globe turns to face each step, so none is ever on its far side.
      if (isGlobe() && focus) turn(focus, duration(), holdShown);
      else holdShown();
      return readoutText(title, rows);
    },
    stepAt: stepOf,
    clear() {
      shown = undefined;
      tooltip?.release();
      pick(undefined);
    },
  };

  return {
    structure: "map",
    interaction,
    // One measure: nothing for a legend entry to set back.
    highlight() {},
    update(next) {
      if (!sameCenter(next, spec)) {
        stopTurning();
        center = centerOf(next);
      }
      spec = next;
      build = buildMap(next);
      geo.setConfig(geoConfig() as never);
      // A step shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      lowered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: next.height, duration: duration(), component: geo, tooltip } as never,
        true,
      );
      container.setData(build.marks as never);
    },
    destroy() {
      stopTurning();
      element.removeEventListener("pointerdown", onPointerDown);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerUp);
      element.removeEventListener("pointercancel", onPointerUp);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("click", onClickCapture, true);
      element.removeEventListener("click", onClick);
      stage?.removeEventListener("keydown", onKeyDown, true);
      container.destroy();
    },
  };
}
