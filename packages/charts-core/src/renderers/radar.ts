/** Radar charts: one SingleContainer holding our own Radar, with spoke-by-spoke readouts. */
import { SingleContainer } from "@unovis/ts/containers/single-container";

import { Radar, type RadarConfigInterface, type RadarSpoke } from "../custom/radar.js";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  niceValueDomain,
  valueTicks,
} from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { resolveSeries, toNumber, visibleSeries } from "../series.js";
import { readChartTheme } from "../theme.js";
import type { ChartIndexFormat, ChartSeries } from "../types.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive, muteAllBut } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, type ChartSpecBase } from "./shared.js";

export interface RadarChartSpec extends ChartSpecBase {
  kind: "radar";
  /** The field naming each spoke, one per row, clockwise from the top. */
  index: string;
  series: readonly ChartSeries[];
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  /** The value at the outer ring. By default the largest value, rounded out to a ring. */
  max?: number;
}

/** Draws `radar` specs. */
export const radarRenderer: ChartRenderer<RadarChartSpec> = {
  structureOf: () => "radar",
  create: createRadar,
};

function buildRadar(element: HTMLElement, spec: RadarChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const series = visibleSeries(resolveSeries(spec.series, spec.hidden));
  const indexType = inferIndexType(spec.data, spec.index);
  const spokes: RadarSpoke[] = spec.data.map((row, index) => ({
    index,
    label: formatIndex(row[spec.index], indexType, spec.indexFormat, spec.locale),
  }));
  // The rings are the ticks a value axis would draw over the same data, from 0.
  const domain = niceValueDomain(
    spec.data,
    series.map((s) => s.key),
    { zero: true },
    [0, spec.max],
  );
  const max = domain && domain[1] > 0 ? domain[1] : 1;
  const family = doc.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const radar: RadarConfigInterface = {
    series: series.map((s) => ({
      key: s.key,
      colorVar: s.colorVar,
      values: spec.data.map((row) => toNumber(row[s.key])),
    })),
    max,
    ticks: valueTicks([0, max]),
    tickFormat: axisValueFormatter(max, spec.valueFormat, spec.locale),
    // Labels are drawn at the emphasis weight; measured a step heavier, so a
    // face that runs wide still fits.
    labelFont: `600 ${theme.captionSize}px ${family}`,
    labelSize: theme.captionSize,
    gap: theme.space2,
  };
  const rows = (i: number): ReadoutRow[] =>
    series.map((s) => ({
      label: s.label,
      value: formatValue(
        toNumber(spec.data[i]?.[s.key]),
        s.format ?? spec.valueFormat,
        spec.locale,
      ),
      colorVar: s.colorVar,
      shape: "line",
    }));
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          // A sector is a wide wedge: the readout follows the pointer rather
          // than sitting beside the whole wedge.
          followCursor: true,
          triggers: {
            [Radar.selectors.sector]: (s: RadarSpoke) =>
              readoutElement(doc, s.label, rows(s.index)),
          },
        }
      : undefined;
  return { spokes, radar, tooltip, rows, keys: new Set(series.map((s) => s.key)) };
}

function createRadar(element: HTMLElement, first: RadarChartSpec): ChartInstance<RadarChartSpec> {
  const doc = element.ownerDocument;
  let built = buildRadar(element, first);
  const radar = new Radar(built.radar);
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<RadarSpoke[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: radar, tooltip } as never,
      built.spokes,
    ),
  );

  /** A spoke's sector: the group d3 bound to it. */
  const sectorOf = (i: number) =>
    [...element.querySelectorAll(`.${Radar.selectors.sector}`)].find(
      (el) => (boundDatum(el) as RadarSpoke | undefined)?.index === i,
    );

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.spokes.length : 0;
    },
    show(i) {
      const spoke = built.spokes[i]!;
      const sector = sectorOf(i);
      const anchor = sector?.querySelector(`.${Radar.selectors.anchor}`) ?? sector;
      if (anchor) tooltip?.hold(readoutElement(doc, spoke.label, built.rows(i)), anchor);
      markActive(element, sector ?? null);
      return readoutText(spoke.label, built.rows(i));
    },
    stepAt(target) {
      const sector =
        target instanceof Element ? target.closest(`.${Radar.selectors.sector}`) : null;
      const index = sector ? (boundDatum(sector) as RadarSpoke | undefined)?.index : undefined;
      return index;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "radar",
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && built.keys.has(key) ? key : null);
    },
    update(spec) {
      built = buildRadar(element, spec);
      radar.setConfig(built.radar);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: radar, tooltip } as never,
        true,
      );
      container.setData(built.spokes as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
