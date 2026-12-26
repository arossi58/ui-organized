/**
 * Funnel charts: how many reach each stage of a process, and how many of each
 * stage go on to the next. Each stage is a bar centred on the plot's middle
 * line, so the whole narrows as the process loses people; a band joins each
 * bar to the next, with the share of the stage before written in it.
 *
 * The marks are our own XY component (`custom/funnel.ts`) in one XYContainer,
 * with the stages' names on the index axis. A centred bar's ends are not
 * values on any axis, so there is no value axis and no gridline: each bar's
 * value is written past its end instead.
 *
 * One measure, so one hue: the first palette slot, with the bands a tint of
 * it. The pointer reads a whole stage, wherever it is along it; the keyboard
 * steps through them in the table's order.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { FunnelStages, type FunnelStage } from "../custom/funnel.js";
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { chartColorVar, toNumber } from "../series.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type { ChartDatum, ChartIndexFormat, ChartOrientation, ChartValueFormat } from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import { SIDE_BY_SIDE_THINNING, categoryTicks, stackedLabelThinning } from "./category-labels.js";

/** What a funnel calls its two rates, in the readout and the table. */
export interface FunnelLabels {
  /** The share of the stage before that reached a stage. */
  conversion: string;
  /** The share of the first stage that reached it. */
  overall: string;
}

export const FUNNEL_LABELS: FunnelLabels = {
  conversion: "Conversion",
  overall: "Overall",
};

export interface FunnelChartSpec extends ChartSpecBase {
  kind: "funnel";
  /** The field each stage is named by. */
  index: string;
  /** The field holding how many reached each stage. */
  value: string;
  /** What the readout calls the value. Default: `value`. */
  valueLabel?: string;
  indexFormat?: ChartIndexFormat;
  /** `horizontal` (the default) runs stages down and bars across; `vertical` the other way. */
  orientation?: ChartOrientation;
  /** Each stage's value past its bar's end. On by default. */
  valueLabels?: boolean;
  /** The share of the stage before, between each pair of stages. On by default. */
  conversionLabels?: boolean;
  /** Names for the two rates. */
  labels?: Partial<FunnelLabels>;
}

/** The funnel's one colour: the first palette slot. */
export const FUNNEL_COLOR = chartColorVar(1);

/** How the rates are written: "40%", "12.5%". */
export const FUNNEL_RATE_FORMAT: ChartValueFormat = { style: "percent", maximumFractionDigits: 1 };

/** One stage, worked out from its row. */
export interface FunnelStageValues {
  /** The row's value: what the table and readout write. */
  value: number | null;
  /** What is drawn: the value, or 0 where it is missing or below 0. */
  size: number;
  /** The share of the stage before that reached it; null for the first, or after a stage of 0. */
  conversion: number | null;
  /** The share of the first stage that reached it; null when the first is 0. */
  overall: number | null;
}

/** Each row's stage, worked out once per data and field: the model's table reads the same. */
export function funnelLayout(
  data: readonly ChartDatum[],
  value: string,
): { stages: FunnelStageValues[]; max: number } {
  return cached(data, `funnel:${value}`, () => {
    const sizes = data.map((row) => {
      const v = toNumber(row[value]);
      return { value: v, size: v !== null && v > 0 ? v : 0 };
    });
    const first = sizes[0]?.size ?? 0;
    const stages = sizes.map((s, i) => {
      const before = i > 0 ? sizes[i - 1]!.size : 0;
      return {
        ...s,
        conversion: i > 0 && before > 0 ? s.size / before : null,
        overall: first > 0 ? s.size / first : null,
      };
    });
    return { stages, max: Math.max(0, ...stages.map((s) => s.size)) };
  });
}

/** A rate as the readout, the label and the table write it: "–" where there is none. */
export function rateText(rate: number | null, locale: string | undefined): string {
  return formatValue(rate, FUNNEL_RATE_FORMAT, locale);
}

const isHorizontal = (spec: FunnelChartSpec) => spec.orientation !== "vertical";

/**
 * The narrowest plot a horizontal funnel is likely drawn in, px: what room for
 * its labels is judged against, since the plot's own width is not known until
 * it is drawn.
 */
const SMALL_PLOT_WIDTH = 240;

function funnelStructure(spec: FunnelChartSpec): string {
  // The orientation changes the axis' role.
  return `funnel:${isHorizontal(spec) ? "h" : "v"}`;
}

/** Draws `funnel` specs. */
export const funnelRenderer: ChartRenderer<FunnelChartSpec> = {
  structureOf: funnelStructure,
  create: createFunnel,
};

interface FunnelBuild {
  stages: FunnelStage[];
  marks: Record<string, unknown>;
  axis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  title(row: ChartDatum): string;
  readout(position: number): ReadoutRow[];
}

function buildFunnel(element: HTMLElement, spec: FunnelChartSpec): FunnelBuild {
  const theme = readChartTheme(element);
  const data = [...spec.data];
  const horizontal = isHorizontal(spec);
  const labels = { ...FUNNEL_LABELS, ...spec.labels };
  const type = inferIndexType(data, spec.index);
  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const labelFont = `600 ${theme.textSize}px ${family}`;

  const { stages: values, max } = funnelLayout(spec.data, spec.value);
  const valueLabels = spec.valueLabels ?? true;
  const conversionLabels = spec.conversionLabels ?? true;
  const stages: FunnelStage[] = values.map((s, i) => ({
    key: `${i}`,
    position: i,
    size: s.size,
    before: i > 0 ? values[i - 1]!.size : undefined,
    colorVar: FUNNEL_COLOR,
    label: valueLabels ? formatValue(s.value, spec.valueFormat, spec.locale) : undefined,
    rate:
      conversionLabels && s.conversion !== null ? rateText(s.conversion, spec.locale) : undefined,
    row: data[i]!,
  }));

  // Bars are centred on 0, the widest reaching both ends of the domain.
  const extent = max > 0 ? max : 1;
  const valueDomain = [-extent / 2, extent / 2];

  // The room labels take past the widest bars' ends: a line of text upright,
  // the widest label sideways. A label needs it only when its bar ends too
  // near the plot's edge for the label to fit inside, judged on a plot as
  // small as one is likely to be.
  let room = 0;
  const plotLength = horizontal ? SMALL_PLOT_WIDTH : spec.height - 48;
  for (const stage of stages) {
    if (!stage.label) continue;
    const size = horizontal ? measureTextWidth(stage.label, labelFont) : theme.textSize;
    const need = Math.ceil(size) + theme.space1;
    const slack = ((extent - stage.size) / extent) * (plotLength / 2);
    if (slack < need) room = Math.max(room, need);
  }

  // Stacked category labels each name a row, so all are shown while the rows
  // have room for them (see stackedLabelThinning).
  const indexThinning = horizontal
    ? stackedLabelThinning(
        data.map((d) => indexText(d[spec.index])),
        (spec.height - 48) / Math.max(data.length, 1),
        theme.textSize,
        Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
        `600 ${theme.textSize}px ${family}`,
      )
    : SIDE_BY_SIDE_THINNING;
  const axis = {
    tickFormat: (i: number) => indexText(data[Math.round(i)]?.[spec.index]),
    tickValues: categoryTicks(data.length, indexThinning),
    // As on horizontal bars: a long name wraps at a width in ems of the axis
    // labels, instead of Unovis measuring it short and cutting it off.
    ...(horizontal
      ? { tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize) }
      : {}),
    gridLine: false,
    tickLine: false,
    // The bars are centred, so there is no baseline for an axis line to be.
    domainLine: false,
    ...indexThinning,
  };

  const readout = (i: number): ReadoutRow[] => {
    const stage = values[i]!;
    const rows: ReadoutRow[] = [
      {
        label: spec.valueLabel ?? spec.value,
        value: formatValue(stage.value, spec.valueFormat, spec.locale),
        colorVar: FUNNEL_COLOR,
        shape: "rect",
      },
    ];
    // The rates the table gives, without its dashes.
    if (stage.conversion !== null)
      rows.push({
        label: labels.conversion,
        value: rateText(stage.conversion, spec.locale),
        colorVar: "transparent",
        shape: "rect",
      });
    if (stage.overall !== null)
      rows.push({
        label: labels.overall,
        value: rateText(stage.overall, spec.locale),
        colorVar: "transparent",
        shape: "rect",
      });
    return rows;
  };

  return {
    stages,
    marks: {
      horizontal,
      barMaxWidth: CHART_MARKS.barMaxWidth,
      barFraction: 1 - CHART_MARKS.groupPadding,
      radius: theme.barRadius,
      gap: 2,
      labelGap: theme.space1,
      labelFont,
      labelSize: theme.textSize,
    },
    axis,
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for the labels past the widest bars.
      padding: horizontal
        ? { top: theme.space1, right: Math.max(theme.space4, room), bottom: theme.space1, left: 0 }
        : { top: Math.max(theme.space2, room), right: theme.space4, bottom: 0, left: theme.space4 },
      // Beside the labels Unovis measured; more beside long stage names, which
      // it under-measures (see the bar chart's margin in xy.ts).
      margin: { top: 0, right: 0, bottom: 0, left: horizontal ? theme.space4 : theme.space1 },
      // Stages read top to bottom in the data's order, the way a funnel narrows.
      yDirection: horizontal ? "south" : "north",
      [horizontal ? "yDomain" : "xDomain"]: [-0.5, Math.max(data.length, 1) - 0.5],
      [horizontal ? "xDomain" : "yDomain"]: valueDomain,
    },
    tooltip: spec.tooltip ?? true,
    title: (row) => indexText(row[spec.index]),
    readout,
  };
}

function createFunnel(
  element: HTMLElement,
  first: FunnelChartSpec,
): ChartInstance<FunnelChartSpec> {
  const doc = element.ownerDocument;
  const horizontal = isHorizontal(first);
  let build = buildFunnel(element, first);
  const marks = new FunnelStages(build_(build.marks));
  const axis = part(new Axis(build_(build.axis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(marks)],
    // The stages' names, on whichever axis runs along them.
    [horizontal ? "yAxis" : "xAxis"]: axis,
    tooltip,
  });
  const container = holder(
    new XYContainer<FunnelStage>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.stages,
    ),
  );

  // The stage the keyboard or a pin is showing, which hover leaves alone, and
  // the stage the pointer is reading: places in `build.stages`.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => {
    const stage = build.stages[i]!;
    return readoutElement(doc, build.title(stage.row), build.readout(stage.position));
  };
  const place = (i: number | undefined) =>
    i === undefined ? undefined : marks.stageElement(build.stages[i]!.position);

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    // Every stage is drawn, so a stage's place is its index in `build.stages`.
    const next = marks.stageAt(event.clientX, event.clientY);
    if (next === hovered) return;
    hovered = next;
    const el = place(next);
    if (next !== undefined && el) {
      tooltip.render(readout(next));
      tooltip.placeByElement(el);
    } else {
      tooltip.hide();
    }
    markActive(element, el ?? null);
  };
  const onPointerLeave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    markActive(element, null);
  };
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerleave", onPointerLeave);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? build.stages.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = place(i);
      if (el) tooltip?.hold(readout(i), el);
      markActive(element, el ?? null);
      const stage = build.stages[i]!;
      return readoutText(build.title(stage.row), build.readout(stage.position));
    },
    stepAt(_target, point) {
      // A click pins the stage the pointer is reading, wherever along it.
      // Read from the point: a tap moves no pointer first.
      return point ? (marks.stageAt(point.clientX, point.clientY) ?? hovered) : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: funnelStructure(first),
    interaction,
    // One measure: nothing else for a legend entry to set back.
    highlight() {},
    update(spec) {
      build = buildFunnel(element, spec);
      marks.setConfig(build_(build.marks));
      axis.setConfig(build_(build.axis));
      // A stage shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.stages as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}
