/**
 * Gauge charts: one SingleContainer holding Unovis' RadialBar (as
 * `GaugeRings`), with ring-by-ring readouts.
 *
 * `arc` sweeps three quarters of a turn, open at the foot, the way a dial
 * reads one value against its maximum; `ring` sweeps a whole turn, for
 * concentric rings each filling toward its own goal. Either way each row of
 * `data` is a ring, the first outermost, over a track that stands for its
 * maximum.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { RadialBar } from "@unovis/ts/components/radial-bar";

import { GaugeRings, GAUGE_CLASS, type GaugeRing } from "../custom/gauge.js";
import { chartLocale, formatValue } from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { chartColorVar, CHART_SLOTS, toNumber } from "../series.js";
import { readChartTheme } from "../theme.js";
import type { ChartColor, ChartDatum, ChartGaugeShape } from "../types.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive, muteAllBut } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, type ChartSpecBase } from "./shared.js";

export interface GaugeChartSpec extends ChartSpecBase {
  kind: "gauge";
  /** The field naming each ring. */
  index: string;
  /** The field holding each ring's value. */
  value: string;
  /**
   * Each ring's maximum, the value its track's end stands for: a number for
   * every ring, or the field holding each ring's own. Default, and wherever a
   * row has none: 100.
   */
  max?: number | string;
  hidden?: readonly string[];
  /** `arc` (the default), three quarters of a turn; or `ring`, a whole turn. */
  shape?: ChartGaugeShape;
  /** Text in the middle: a short label, and the figure it names. Default, for one ring: its value and its name. */
  centerLabel?: string;
  centerValue?: string;
  /** What the readout and the table call each figure. Default: `value`, "Max", "Share". */
  valueLabel?: string;
  maxLabel?: string;
  shareLabel?: string;
}

/** The labels a readout and the table give each figure, unless the chart is given its own. */
export const GAUGE_LABELS = { max: "Max", share: "Share" } as const;

/** Three quarters of a turn, open at the foot, from twelve o'clock as Unovis counts. */
const ARC: [number, number] = [-0.75 * Math.PI, 0.75 * Math.PI];
const TURN: [number, number] = [0, 2 * Math.PI];

/** A ring, with what the legend and the table need. */
export interface GaugeCategory extends GaugeRing {
  color: ChartColor;
  hidden: boolean;
  /** The value's share of the maximum, or null with no value. */
  share: number | null;
}

/**
 * Each row as a ring, in the data's order, coloured by its place: palette
 * slots never move, so hiding a ring repaints no other.
 */
export function gaugeCategories(
  data: readonly ChartDatum[],
  index: string,
  value: string,
  max?: number | string,
  hidden: readonly string[] = [],
): GaugeCategory[] {
  return data.map((row, i) => {
    const key = String(row[index] ?? "");
    const v = toNumber(row[value]);
    const m = typeof max === "number" ? max : max ? toNumber(row[max]) : null;
    const top = m !== null && m > 0 ? m : 100;
    const color: ChartColor = i < CHART_SLOTS ? ((i + 1) as ChartColor) : "other";
    return {
      key,
      label: key,
      value: v,
      max: top,
      share: v === null ? null : v / top,
      color,
      colorVar: chartColorVar(color),
      hidden: hidden.includes(key),
    };
  });
}

/** A share as the table and the readout write it. */
export function shareText(share: number | null, locale?: string): string {
  if (share === null) return "–";
  return new Intl.NumberFormat(chartLocale(locale), {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(share);
}

/** Draws `gauge` specs. */
export const gaugeRenderer: ChartRenderer<GaugeChartSpec> = {
  structureOf: () => "gauge",
  create: createGauge,
};

function buildGauge(element: HTMLElement, spec: GaugeChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const categories = gaugeCategories(spec.data, spec.index, spec.value, spec.max, spec.hidden);
  const rings = categories.filter((c) => !c.hidden);
  const one = rings.length === 1 ? rings[0] : undefined;
  const labels = {
    value: spec.valueLabel ?? spec.value,
    max: spec.maxLabel ?? GAUGE_LABELS.max,
    share: spec.shareLabel ?? GAUGE_LABELS.share,
  };
  const valueText = (v: number | null) => formatValue(v, spec.valueFormat, spec.locale);
  const gauge = {
    id: (d: GaugeCategory) => d.key,
    // A missing value leaves its track bare; one below 0 draws as 0.
    value: (d: GaugeCategory) => (d.value === null ? null : Math.max(0, d.value)),
    maxValue: (d: GaugeCategory) => d.max,
    color: (d: GaugeCategory) => d.colorVar,
    angleRange: spec.shape === "ring" ? TURN : ARC,
    trackPadding: theme.space1,
    barMinAngle: 0,
    showBackground: true,
    // One ring names itself in the middle; several are named by the legend.
    centralLabel: spec.centerValue ?? (one ? valueText(one.value) : undefined),
    centralSubLabel: spec.centerLabel ?? (one ? one.label : undefined),
  };
  const rows = (c: GaugeCategory): ReadoutRow[] => [
    { label: labels.value, value: valueText(c.value), colorVar: c.colorVar, shape: "rect" },
    { label: labels.max, value: valueText(c.max), colorVar: "transparent", shape: "rect" },
    {
      label: labels.share,
      value: shareText(c.share, spec.locale),
      colorVar: "transparent",
      shape: "rect",
    },
  ];
  const readout = (d: { data: GaugeCategory }) => readoutElement(doc, d.data.label, rows(d.data));
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          // The track reads out as its ring does, so a ring barely begun is
          // still easy to point at.
          triggers: {
            [RadialBar.selectors.bar]: readout,
            [RadialBar.selectors.background]: readout,
          },
        }
      : undefined;
  return { rings, gauge, tooltip, rows, keys: new Set(rings.map((r) => r.key)) };
}

function createGauge(element: HTMLElement, first: GaugeChartSpec): ChartInstance<GaugeChartSpec> {
  const doc = element.ownerDocument;
  let built = buildGauge(element, first);
  const rings = new GaugeRings(built.gauge as never);
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<GaugeCategory[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: rings, tooltip } as never,
      built.rings,
    ),
  );

  /** A ring's mark, or its track: the path d3 bound to it. */
  const markOf = (key: string, cls: string) =>
    [...element.querySelectorAll(`.${cls}`)].find(
      (el) => (boundDatum(el) as { data?: GaugeCategory } | undefined)?.data?.key === key,
    );

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.rings.length : 0;
    },
    show(i) {
      const ring = built.rings[i]!;
      const mark = markOf(ring.key, GAUGE_CLASS.ring);
      // A ring with nothing drawn is placed by its track.
      const anchor = ring.value ? mark : markOf(ring.key, GAUGE_CLASS.track);
      if (anchor) tooltip?.hold(readoutElement(doc, ring.label, built.rows(ring)), anchor);
      markActive(element, mark ?? null);
      return readoutText(ring.label, built.rows(ring));
    },
    stepAt(target) {
      const el =
        target instanceof Element
          ? target.closest(`.${GAUGE_CLASS.ring}, .${GAUGE_CLASS.track}`)
          : null;
      const key = el && (boundDatum(el) as { data?: GaugeCategory } | undefined)?.data?.key;
      const i = key ? built.rings.findIndex((r) => r.key === key) : -1;
      return i < 0 ? undefined : i;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "gauge",
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && built.keys.has(key) ? key : null);
    },
    update(spec) {
      built = buildGauge(element, spec);
      rings.setConfig(built.gauge as never);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: rings, tooltip } as never,
        true,
      );
      container.setData(built.rings as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
