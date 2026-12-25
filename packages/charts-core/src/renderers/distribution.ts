/**
 * Distribution charts: how one measure's values spread within each group, as
 * box plots, violins, ridges or a swarm of dots.
 *
 * The marks are our own XY component (`custom/distribution.ts`) in one
 * XYContainer. Box plots, violins and beeswarms stand upright, a column per
 * group in the order the groups first appear, against a value axis rounded out
 * to a tick. A ridgeline lays each group along a row of its own, values
 * across, its ridge rising into the row above.
 *
 * Every number drawn is one the table gives: the quartiles, the 1.5 × IQR
 * whiskers and the outliers come from `boxSummary`, and the violins' and
 * ridges' shapes from `kernelDensity` on a fixed grid, so they come out the
 * same every time.
 *
 * One measure, so one hue: the first palette slot, the groups named by the
 * index axis. The pointer reads a whole group, wherever it is along it, except
 * on a beeswarm, where it reads the dot nearest it; the keyboard steps through
 * the groups in the table's order.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";

import {
  DistributionMarks,
  type DistributionDot,
  type DistributionGroupMarks,
} from "../custom/distribution.js";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  niceDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { chartColorVar, groupKey, toNumber } from "../series.js";
import { kernelDensity, silvermanBandwidth, type DensityPoint } from "../stats/kde.js";
import { cached } from "../stats/memo.js";
import { boxSummary, type BoxSummary } from "../stats/quantile.js";
import {
  DISTRIBUTION_COLUMNS,
  DISTRIBUTION_LABELS,
  distributionCells,
  type DistributionLabels,
} from "../tables/distribution.js";
import { readChartTheme } from "../theme.js";
import type { ChartDatum, ChartDistributionVariant, ChartIndexFormat } from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import { SIDE_BY_SIDE_THINNING, categoryTicks, stackedLabelThinning } from "./category-labels.js";

export interface DistributionChartSpec extends ChartSpecBase {
  kind: "distribution";
  /** The field naming each value's group. */
  index: string;
  /** The field holding the values. */
  value: string;
  /** What the readout calls a beeswarm dot's value. Default: `value`. */
  valueLabel?: string;
  indexFormat?: ChartIndexFormat;
  /** How each group is drawn. Default `box`. */
  variant?: ChartDistributionVariant;
  /** Names for the summary's columns, in the readout. */
  labels?: Partial<DistributionLabels>;
}

/** The chart's one colour: the first palette slot. */
export const DISTRIBUTION_COLOR = chartColorVar(1);

/**
 * A ridgeline's rows: each at least this tall, in px, and the tallest ridge
 * rising this many rows, so it overlaps the row above by half.
 */
export const RIDGE_ROW = 32;
export const RIDGE_HEIGHT = 1.5;
/** Below the last row: its baseline's padding and the value axis' labels, in px. */
const RIDGE_AXIS = 32;

/**
 * The least plot height that gives `count` ridges a row of `RIDGE_ROW` each,
 * the first with room to rise: a ridgeline grows with its groups.
 */
export function ridgelineHeight(count: number): number {
  return Math.ceil((Math.max(count, 1) - 1 + RIDGE_HEIGHT) * RIDGE_ROW) + RIDGE_AXIS;
}

/** The marks' sizes, in px: boxes and violins capped like bars, dots as a line's points. */
const MARKS = {
  boxMaxWidth: 32,
  violinMaxWidth: 64,
  bandFraction: 0.6,
  innerWidth: CHART_MARKS.dumbbellWidth,
  dotRadius: CHART_MARKS.pointRadius,
  dotPadding: 1,
} as const;

/** One group: its values, and the numbers the plot and the table draw from them. */
export interface DistributionGroup {
  key: string;
  /** Its place: groups sit at 0, 1, 2… in the order they first appear. */
  position: number;
  /** Its value of the index field, as its first row holds it. */
  name: unknown;
  /** Each of its values with its row, in the data's order. */
  dots: DistributionDot[];
  /** Its values, ascending. */
  values: number[];
  summary: BoxSummary | null;
}

/**
 * The groups, in the order they first appear, worked out once per data and
 * fields: the model's table reads the same. A row's group is its index value
 * as text, as a scatter's is; a row without a number joins its group and adds
 * nothing to it.
 */
export function distributionGroups(
  data: readonly ChartDatum[],
  index: string,
  value: string,
): { groups: DistributionGroup[]; extent: [number, number] | null } {
  return cached(data, `distribution:${index}:${value}`, () => {
    const byKey = new Map<string, DistributionGroup>();
    data.forEach((row, i) => {
      const key = groupKey(row, index);
      let group = byKey.get(key);
      if (!group) {
        group = {
          key: `${byKey.size}`,
          position: byKey.size,
          name: row[index],
          dots: [],
          values: [],
          summary: null,
        };
        byKey.set(key, group);
      }
      const v = toNumber(row[value]);
      if (v !== null) group.dots.push({ key: `${i}`, value: v, row: i });
    });
    const groups = [...byKey.values()];
    let min = Infinity;
    let max = -Infinity;
    for (const group of groups) {
      group.values = group.dots.map((d) => d.value).sort((a, b) => a - b);
      group.summary = boxSummary(group.values);
      if (group.summary) {
        min = Math.min(min, group.summary.min);
        max = Math.max(max, group.summary.max);
      }
    }
    return { groups, extent: Number.isFinite(min) ? [min, max] : null };
  });
}

/**
 * The value axis: every value, rounded out to a tick. One value, or many the
 * same, gets a step either side, so it is drawn mid-axis.
 */
export function distributionDomain(extent: [number, number] | null): [number, number] | null {
  if (!extent) return null;
  const [min, max] = extent;
  if (max > min) return niceDomain(min, max);
  const pad = Math.abs(min) / 10 || 1;
  return niceDomain(min - pad, max + pad);
}

/**
 * Each group's smoothed density, and the highest any reaches, for violins and
 * ridges. A violin is read across its own values only, so it ends at its least
 * and its most rather than suggesting values past them. A ridge is read three
 * bandwidths past its values either side, within the axis, so it comes down
 * to its row's baseline and no further: a ridge spans its own values, not the
 * whole row. A group whose values are all the same is given a bandwidth of a
 * fortieth of the axis, where Silverman's rule has nothing to go on.
 */
function densities(
  data: readonly ChartDatum[],
  spec: Pick<DistributionChartSpec, "index" | "value">,
  groups: readonly DistributionGroup[],
  variant: ChartDistributionVariant,
  domain: [number, number],
): { byGroup: DensityPoint[][]; max: number } {
  return cached(
    data,
    `distribution-density:${spec.index}:${spec.value}:${variant}:${domain.join(",")}`,
    () => {
      const span = domain[1] - domain[0];
      const byGroup = groups.map((group) => {
        const s = group.summary;
        if (!s) return [];
        if (variant === "violin") {
          if (!(s.max > s.min)) return [];
          return kernelDensity(group.values, { domain: [s.min, s.max], points: 64 });
        }
        const bandwidth = s.max > s.min ? silvermanBandwidth(group.values) : span / 40;
        const reach: [number, number] = [
          Math.max(domain[0], s.min - 3 * bandwidth),
          Math.min(domain[1], s.max + 3 * bandwidth),
        ];
        return kernelDensity(group.values, { domain: reach, points: 100, bandwidth });
      });
      const max = Math.max(0, ...byGroup.flatMap((points) => points.map((p) => p.density)));
      return { byGroup, max };
    },
  );
}

const variantOf = (spec: DistributionChartSpec) => spec.variant ?? "box";

function distributionStructure(spec: DistributionChartSpec): string {
  // Each variant draws its own marks, and a ridgeline turns the axes round.
  return `distribution:${variantOf(spec)}`;
}

/** Draws `distribution` specs. */
export const distributionRenderer: ChartRenderer<DistributionChartSpec> = {
  structureOf: distributionStructure,
  create: createDistribution,
};

interface DistributionBuild {
  groups: DistributionGroup[];
  marks: Record<string, unknown>;
  marksData: DistributionGroupMarks[];
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  beeswarm: boolean;
  title(group: DistributionGroup): string;
  /** A group's readout: its summary, as its table row gives it. */
  summary(group: DistributionGroup): ReadoutRow[];
  /** A beeswarm dot's readout: its value. */
  dot(dot: DistributionDot): ReadoutRow[];
}

/** A group's summary as readout rows: the table's cells, each named. The median is keyed in the chart's colour. */
export function distributionReadout(
  summary: BoxSummary | null,
  labels: DistributionLabels,
  spec: Pick<DistributionChartSpec, "valueFormat" | "locale">,
): ReadoutRow[] {
  const cells = distributionCells(summary, spec.valueFormat, spec.locale);
  return DISTRIBUTION_COLUMNS.map((key, i) => ({
    label: labels[key],
    value: cells[i]!,
    colorVar: key === "median" ? DISTRIBUTION_COLOR : "transparent",
    shape: "rect",
  }));
}

function buildDistribution(element: HTMLElement, spec: DistributionChartSpec): DistributionBuild {
  const theme = readChartTheme(element);
  const variant = variantOf(spec);
  const ridge = variant === "ridgeline";
  const labels = { ...DISTRIBUTION_LABELS, ...spec.labels };
  const type = inferIndexType(spec.data, spec.index);
  const header = (group: DistributionGroup) =>
    formatIndex(group.name, type, spec.indexFormat, spec.locale) || "–";

  const { groups, extent } = distributionGroups(spec.data, spec.index, spec.value);
  const valueDomain = distributionDomain(extent);
  const density =
    valueDomain && (variant === "violin" || ridge)
      ? densities(spec.data, spec, groups, variant, valueDomain)
      : undefined;
  const marksData: DistributionGroupMarks[] = groups.map((group, i) => ({
    key: group.key,
    position: group.position,
    summary: group.summary,
    density: density?.byGroup[i],
    dots: variant === "beeswarm" ? group.dots : undefined,
    colorVar: DISTRIBUTION_COLOR,
  }));

  const ticks = valueDomain ? valueTicks(valueDomain) : undefined;
  const valueTick = axisValueFormatter(
    extent ? Math.max(Math.abs(extent[0]), Math.abs(extent[1])) : 0,
    ticks ? tickPrecision(ticks, spec.valueFormat) : spec.valueFormat,
    spec.locale,
  );
  const count = Math.max(groups.length, 1);

  // A ridgeline's names stack, one per ridge, so all are shown while the ridges
  // have room for them (see stackedLabelThinning).
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  const groupThinning = ridge
    ? stackedLabelThinning(
        groups.map(header),
        (spec.height - 48) / count,
        theme.textSize,
        Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize),
        `600 ${theme.textSize}px ${family}`,
      )
    : SIDE_BY_SIDE_THINNING;
  const indexAxis = {
    tickFormat: (i: number) => {
      const group = groups[Math.round(i)];
      return group ? header(group) : "";
    },
    tickValues: categoryTicks(groups.length, groupThinning),
    // As on horizontal bars: a long name beside a ridge wraps at a width in
    // ems of the axis labels, instead of Unovis measuring it short.
    ...(ridge
      ? { tickTextWidth: Math.round((CHART_MARKS.categoryLabelWidth / 10) * theme.textSize) }
      : {}),
    gridLine: false,
    tickLine: false,
    // Nothing grows from a baseline, so there is none for an axis line to be.
    domainLine: false,
    ...groupThinning,
  };
  const valueAxis = {
    tickFormat: valueTick,
    numTicks: VALUE_TICKS,
    ...(ticks ? { tickValues: ticks } : {}),
    gridLine: true,
    tickLine: false,
    domainLine: false,
  };

  // A dot or a whisker's cap on either end of the value axis reaches past it.
  const edge = MARKS.dotRadius + 2;
  const container = ridge
    ? {
        // Rows read top to bottom in the order the groups first appear, the
        // first ridge with room above it to rise into.
        yDirection: "south",
        yDomain: [-RIDGE_HEIGHT, count - 1],
        ...(valueDomain ? { xDomain: valueDomain } : {}),
        padding: { top: theme.space1, right: theme.space4, bottom: theme.space2, left: 0 },
        // Beside the labels Unovis measured; more beside long group names,
        // which it under-measures (see the bar chart's margin in xy.ts).
        margin: { top: 0, right: 0, bottom: 0, left: theme.space4 },
      }
    : {
        xDomain: [-0.5, count - 0.5],
        ...(valueDomain ? { yDomain: valueDomain } : {}),
        // Room for the top value label, centred on the top gridline, and for
        // a dot on either end of the axis.
        padding: { top: Math.max(theme.space2, edge), right: theme.space4, bottom: edge, left: 0 },
        margin: { top: 0, right: 0, bottom: 0, left: theme.space1 },
      };

  return {
    groups,
    marksData,
    marks: {
      variant,
      densityMax: density?.max ?? 1,
      ...MARKS,
      radius: Math.min(theme.barRadius, 4),
      ridgeHeight: RIDGE_HEIGHT,
    },
    xAxis: ridge ? valueAxis : indexAxis,
    yAxis: ridge ? indexAxis : valueAxis,
    container: { height: spec.height, duration: duration(), ...container },
    tooltip: spec.tooltip ?? true,
    beeswarm: variant === "beeswarm",
    title: header,
    summary: (group) => distributionReadout(group.summary, labels, spec),
    dot: (dot) => [
      {
        label: spec.valueLabel ?? spec.value,
        value: formatValue(dot.value, spec.valueFormat, spec.locale),
        colorVar: DISTRIBUTION_COLOR,
        shape: "point",
      },
    ],
  };
}

function createDistribution(
  element: HTMLElement,
  first: DistributionChartSpec,
): ChartInstance<DistributionChartSpec> {
  const doc = element.ownerDocument;
  let build = buildDistribution(element, first);
  const marks = new DistributionMarks(build_(build.marks));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(marks)],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<DistributionGroupMarks>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.marksData,
    ),
  );

  // The group the keyboard or a pin is showing, which hover leaves alone; and
  // what the pointer is reading: a group, or on a beeswarm a dot and its group.
  let shown: number | undefined;
  let hovered: { group: number; dot?: DistributionDot } | undefined;
  const groupReadout = (i: number) => {
    const group = build.groups[i]!;
    return readoutElement(doc, build.title(group), build.summary(group));
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    let next: typeof hovered;
    if (build.beeswarm) {
      next = marks.dotAt(event.clientX, event.clientY, CHART_MARKS.pointHitRadius);
    } else {
      const group = marks.groupAt(event.clientX, event.clientY);
      next = group === undefined ? undefined : { group };
    }
    if (next?.group === hovered?.group && next?.dot === hovered?.dot) return;
    hovered = next;
    let el: Element | undefined;
    if (next?.dot) {
      el = marks.dotElement(next.dot.key);
      const group = build.groups[next.group]!;
      if (el) {
        tooltip.render(readoutElement(doc, build.title(group), build.dot(next.dot)));
        tooltip.placeByElement(el as SVGElement);
      }
    } else if (next) {
      el = marks.groupElement(next.group);
      if (el) {
        tooltip.render(groupReadout(next.group));
        tooltip.placeByElement(el as SVGElement);
      }
    }
    if (!el) tooltip.hide();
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
      return tooltip ? build.groups.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = marks.groupElement(i);
      if (el) tooltip?.hold(groupReadout(i), el);
      markActive(element, el ?? null);
      const group = build.groups[i]!;
      return readoutText(build.title(group), build.summary(group));
    },
    stepAt(_target, point) {
      // A click pins the group the pointer is reading; on a beeswarm, the
      // group of the dot it is reading, whose summary the step then shows.
      // Read from the point: a tap moves no pointer first.
      if (!point) return hovered?.group;
      const { clientX: x, clientY: y } = point;
      if (build.beeswarm) {
        const dot = marks.dotAt(x, y, CHART_MARKS.pointHitRadius);
        if (dot) return dot.group;
      }
      return marks.groupAt(x, y) ?? hovered?.group;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: distributionStructure(first),
    interaction,
    // One measure: nothing else for a legend entry to set back.
    highlight() {},
    update(spec) {
      build = buildDistribution(element, spec);
      marks.setConfig(build_(build.marks));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A group shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.marksData as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}
