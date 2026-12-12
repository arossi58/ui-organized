/** Radial charts: one SingleContainer holding our own Radial, with row-by-row readouts. */
import { SingleContainer } from "@unovis/ts/containers/single-container";

import { Radial, type RadialConfigInterface, type RadialSpoke } from "../custom/radial.js";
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
import type { ChartIndexFormat, ChartRadialVariant, ChartSeries } from "../types.js";
import { CHART_MARKS } from "../marks.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive, muteAllBut } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, type ChartSpecBase } from "./shared.js";

export interface RadialChartSpec extends ChartSpecBase {
  kind: "radial";
  /** The field naming each row, clockwise from the top. */
  index: string;
  series: readonly ChartSeries[];
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  /** `bar` (the default), `line` or `area`. */
  variant?: ChartRadialVariant;
  /** The value at the rim. By default the largest value, rounded out to a ring. */
  max?: number;
}

/** Draws `radial` specs. */
export const radialRenderer: ChartRenderer<RadialChartSpec> = {
  structureOf: () => "radial",
  create: createRadial,
};

function buildRadial(element: HTMLElement, spec: RadialChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const series = visibleSeries(resolveSeries(spec.series, spec.hidden));
  const variant = spec.variant ?? "bar";
  const indexType = inferIndexType(spec.data, spec.index);
  const spokes: RadialSpoke[] = spec.data.map((row, index) => ({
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
  const radial: RadialConfigInterface = {
    series: series.map((s) => ({
      key: s.key,
      colorVar: s.colorVar,
      values: spec.data.map((row) => toNumber(row[s.key])),
    })),
    variant,
    max,
    ticks: valueTicks([0, max]),
    tickFormat: axisValueFormatter(max, spec.valueFormat, spec.locale),
    // Names are drawn at the emphasis weight; measured a step heavier, so a
    // face that runs wide still fits.
    labelFont: `600 ${theme.captionSize}px ${family}`,
    labelSize: theme.captionSize,
    gap: theme.space2,
    barFraction: 1 - CHART_MARKS.groupPadding,
    radius: theme.donutRadius,
    barGap: 2,
  };
  const shape = variant === "bar" ? "rect" : "line";
  const rows = (i: number): ReadoutRow[] =>
    series.map((s) => ({
      label: s.label,
      value: formatValue(
        toNumber(spec.data[i]?.[s.key]),
        s.format ?? spec.valueFormat,
        spec.locale,
      ),
      colorVar: s.colorVar,
      shape,
    }));
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          // A sector is a wedge from the centre to the rim: the readout
          // follows the pointer rather than sitting beside the whole wedge.
          followCursor: true,
          triggers: {
            [Radial.selectors.sector]: (s: RadialSpoke) =>
              readoutElement(doc, s.label, rows(s.index)),
          },
        }
      : undefined;
  return { spokes, radial, tooltip, rows, keys: new Set(series.map((s) => s.key)) };
}

function createRadial(
  element: HTMLElement,
  first: RadialChartSpec,
): ChartInstance<RadialChartSpec> {
  const doc = element.ownerDocument;
  let built = buildRadial(element, first);
  const radial = new Radial(built.radial);
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<RadialSpoke[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: radial, tooltip } as never,
      built.spokes,
    ),
  );

  /** A row's sector: the group d3 bound to it. */
  const sectorOf = (i: number) =>
    [...element.querySelectorAll(`.${Radial.selectors.sector}`)].find(
      (el) => (boundDatum(el) as RadialSpoke | undefined)?.index === i,
    );

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.spokes.length : 0;
    },
    show(i) {
      const spoke = built.spokes[i]!;
      const sector = sectorOf(i);
      const anchor = sector?.querySelector(`.${Radial.selectors.anchor}`) ?? sector;
      if (anchor) tooltip?.hold(readoutElement(doc, spoke.label, built.rows(i)), anchor);
      markActive(element, sector ?? null);
      return readoutText(spoke.label, built.rows(i));
    },
    stepAt(target) {
      const sector =
        target instanceof Element ? target.closest(`.${Radial.selectors.sector}`) : null;
      return sector ? (boundDatum(sector) as RadialSpoke | undefined)?.index : undefined;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "radial",
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && built.keys.has(key) ? key : null);
    },
    update(spec) {
      built = buildRadial(element, spec);
      radial.setConfig(built.radial);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: radial, tooltip } as never,
        true,
      );
      container.setData(built.spokes as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
