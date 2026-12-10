/**
 * Maps: one SingleContainer holding our own Geo, an area per shape, each
 * filled by its value from the sequential scale.
 *
 * The rows name their areas; each is matched to a shape by the shape's id, or
 * by a property of it. A shape no row names is drawn in the no-data fill, so
 * the map stays whole; a row that names no shape is left off the map (the
 * table, which holds every row, still lists it).
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { feature } from "topojson-client";

import { Geo, type GeoArea, type GeoProjectionName } from "../custom/geo.js";
import { formatValue } from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { toNumber } from "../series.js";
import { cached } from "../stats/memo.js";
import type { ChartTopology } from "../types.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, type ChartSpecBase } from "./shared.js";

export interface MapChartSpec extends ChartSpecBase {
  kind: "map";
  /** The shapes, as TopoJSON (world-atlas' and us-atlas' files are). */
  topology: ChartTopology;
  /** Which of the topology's objects to draw. By default its first. */
  object?: string;
  /** The row field naming each row's area. */
  index: string;
  /** What the index matches on each shape: its `id` (the default), or a property's name. */
  match?: string;
  /** The row field holding each area's value. */
  value: string;
  /** The value's name in the readout. By default the field's. */
  valueLabel?: string;
  projection?: GeoProjectionName;
  /** Longitude and latitude to turn to the centre. */
  rotate?: readonly [number, number] | readonly [number, number, number];
  /** Lines of latitude and longitude, where the projection shows the whole sphere. On by default. */
  graticule?: boolean;
}

/** topojson-client's own idea of a topology, which `ChartTopology` stands in for publicly. */
type Topology = Parameters<typeof feature>[0];

/**
 * The sequential scale's steps (`--color-chart-seq-1..7`). The scale tokens
 * are optional in a theme, so each falls back to slot 1's colour mixed into
 * the surface by its step: lightest to strongest on a light surface, and the
 * other way about on a dark one, as the tokens themselves run.
 */
const SEQ_STEPS = 7;
const seqVar = (step: number) =>
  `var(--color-chart-seq-${step}, color-mix(in oklab, var(--color-chart-1) ${Math.round(
    (step / SEQ_STEPS) * 100,
  )}%, var(--chart-surface)))`;

/** Draws `map` specs. */
export const mapRenderer: ChartRenderer<MapChartSpec> = {
  structureOf: () => "map",
  create: createMap,
};

/** A topology object's shapes as GeoJSON, worked out once per topology. */
function shapesOf(topology: ChartTopology, object: string) {
  return cached(topology, `shapes:${object}`, () => {
    const t = topology as unknown as Topology;
    const collection = feature(t, t.objects[object]!);
    return "features" in collection ? collection.features : [collection];
  });
}

function buildMap(element: HTMLElement, spec: MapChartSpec) {
  const doc = element.ownerDocument;
  const object = spec.object ?? Object.keys(spec.topology.objects)[0] ?? "";
  const shapes = object in spec.topology.objects ? shapesOf(spec.topology, object) : [];
  const keyOf = (shape: (typeof shapes)[number]) =>
    String((spec.match ? shape.properties?.[spec.match] : shape.id) ?? "");

  // Each row's value, by the area it names; the first row for an area wins.
  const valueOf = new Map<string, number | null>();
  for (const row of spec.data) {
    const key = String(row[spec.index] ?? "");
    if (!valueOf.has(key)) valueOf.set(key, toNumber(row[spec.value]));
  }
  // The scale runs over the areas drawn: a row naming no shape doesn't stretch it.
  const drawn = new Set(shapes.map(keyOf));
  const values = [...valueOf.entries()]
    .filter(([key, v]) => v !== null && drawn.has(key))
    .map(([, v]) => v as number);
  const low = Math.min(...values);
  const high = Math.max(...values);
  // Equal steps from the lowest value to the highest. One value throughout
  // takes the middle step.
  const step = (v: number) =>
    high > low ? Math.min(SEQ_STEPS, 1 + Math.floor(((v - low) / (high - low)) * SEQ_STEPS)) : 4;

  const areas: GeoArea[] = shapes.map((shape, i) => {
    const key = keyOf(shape);
    const value = valueOf.get(key) ?? null;
    return {
      // Unique even where a topology repeats or leaves out ids.
      id: `${key}#${i}`,
      label: String(shape.properties?.name ?? key),
      feature: shape,
      value,
      colorVar: value === null ? undefined : seqVar(step(value)),
    };
  });
  // The steps a reader moves through: every area with a value, in the rows' order.
  const byKey = new Map(areas.map((a, i) => [keyOf(shapes[i]!), a]));
  const steps = [...valueOf.entries()]
    .filter(([, v]) => v !== null)
    .map(([key]) => byKey.get(key))
    .filter((a): a is GeoArea => a !== undefined);

  const rows = (area: GeoArea): ReadoutRow[] => [
    {
      label: spec.valueLabel ?? spec.value,
      value: formatValue(area.value, spec.valueFormat, spec.locale),
      colorVar: area.colorVar ?? "var(--color-chart-grid)",
      shape: "rect",
    },
  ];
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          // An area can be a continent: the readout follows the pointer.
          followCursor: true,
          triggers: {
            [Geo.selectors.area]: (area: GeoArea) => readoutElement(doc, area.label, rows(area)),
          },
        }
      : undefined;
  return {
    areas,
    steps,
    rows,
    tooltip,
    geo: {
      projection: spec.projection ?? "equalEarth",
      rotate: spec.rotate,
      graticule: spec.graticule ?? true,
    },
  };
}

function createMap(element: HTMLElement, first: MapChartSpec): ChartInstance<MapChartSpec> {
  const doc = element.ownerDocument;
  let built = buildMap(element, first);
  const geo = new Geo(built.geo);
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<GeoArea[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: geo, tooltip } as never,
      built.areas,
    ),
  );

  /** An area's path: the one d3 bound to it. */
  const pathOf = (area: GeoArea) =>
    [...element.querySelectorAll(`.${Geo.selectors.area}`)].find((el) => boundDatum(el) === area);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.steps.length : 0;
    },
    show(i) {
      const area = built.steps[i]!;
      const path = pathOf(area);
      if (path) tooltip?.hold(readoutElement(doc, area.label, built.rows(area)), path);
      markActive(element, path ?? null);
      return readoutText(area.label, built.rows(area));
    },
    stepAt(target) {
      const area = target instanceof Element ? boundDatum(target) : undefined;
      const i = built.steps.indexOf(area as GeoArea);
      return i < 0 ? undefined : i;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "map",
    interaction,
    update(spec) {
      built = buildMap(element, spec);
      geo.setConfig(built.geo);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: geo, tooltip } as never,
        true,
      );
      container.setData(built.areas as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
