/**
 * Sankey charts: how much flows from each thing to the next. Each row of the
 * data is one flow, from a source to a target, and the nodes are every name
 * the flows mention. A node is a bar as tall as what passes through it; a
 * flow is a band from its source to its target, as wide as its value.
 *
 * Unovis' Sankey draws it, in one SingleContainer. What is ours: the nodes
 * and their colours come from the rows, flows that cannot be drawn are left
 * out before Unovis sees them (it logs, or d3-sankey throws, on each), the
 * layout runs a fixed number of iterations so it comes out the same every
 * time, and the keyboard steps through the flows in the table's order.
 *
 * Every node takes a palette slot in the order the rows first name it, and
 * each flow is a tint of its source's colour, so a band reads as leaving the
 * node it shares a colour with.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { Sankey } from "@unovis/ts/components/sankey";
import { TrimMode } from "@unovis/ts/types/text";

import { formatValue } from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { CHART_SLOTS, chartColorVar, toNumber } from "../series.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type { ChartColor, ChartDatum } from "../types.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

/** What a Sankey calls a node's two totals, in the readout. */
export interface SankeyLabels {
  /** What flows into a node. */
  in: string;
  /** What flows out of it. */
  out: string;
}

export const SANKEY_LABELS: SankeyLabels = { in: "In", out: "Out" };

export interface SankeyChartSpec extends ChartSpecBase {
  kind: "sankey";
  /** The field naming where each flow comes from. */
  source: string;
  /** The field naming where it goes. */
  target: string;
  /** The field holding how much flows. */
  value: string;
  /** What the readout calls the value. Default: `value`. */
  valueLabel?: string;
  /**
   * The order nodes sit in, top to bottom, within each column, by name. Names
   * not listed follow, in the order the rows first name them. Without it the
   * layout orders each column to keep flows from crossing.
   */
  nodeOrder?: readonly string[];
  /** Names for a node's two totals. */
  labels?: Partial<SankeyLabels>;
}

/** One node: a name the flows mention, its colour, and what passes through it. */
export interface SankeyNodeValues {
  name: string;
  color: ChartColor;
  colorVar: string;
  /** What flows in from the left, and out to the right. */
  in: number;
  out: number;
}

/** One flow that is drawn: a row with a source, a target and an amount above 0. */
export interface SankeyFlow {
  /** The row's place in the data. */
  row: number;
  source: string;
  target: string;
  value: number;
}

/**
 * How many times d3-sankey relaxes each column. It is Unovis' default, set
 * here so the layout is the same whatever Unovis' default becomes: the
 * relaxation is deterministic, so a fixed count gives the same picture on
 * every run and in every library.
 */
export const SANKEY_ITERATIONS = 32;

/** A node's bar, across, in px: thin, so the flows are the ink. */
const NODE_WIDTH = 12;

/** A name, as text: `2024` and `"2024"` are the same node; nothing is no node. */
function nameOf(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const name = String(value);
  return name === "" ? null : name;
}

/**
 * The nodes and the drawn flows, worked out once per data and fields: the
 * model's table reads the same.
 *
 * A row is a flow when it names a source and a different target and moves an
 * amount above 0. A flow that would close a loop (a target that already
 * reaches its source) is left out too: a Sankey runs one way, and d3-sankey
 * throws on a loop. Rows are taken in order, so the first of a loop is kept.
 */
export function sankeyLayout(
  data: readonly ChartDatum[],
  source: string,
  target: string,
  value: string,
): { nodes: SankeyNodeValues[]; flows: SankeyFlow[] } {
  return cached(data, `sankey:${source}:${target}:${value}`, () => {
    const flows: SankeyFlow[] = [];
    const next = new Map<string, Set<string>>();
    const reaches = (from: string, to: string) => {
      const seen = new Set<string>();
      const stack = [from];
      while (stack.length) {
        const at = stack.pop()!;
        if (at === to) return true;
        if (seen.has(at)) continue;
        seen.add(at);
        for (const n of next.get(at) ?? []) stack.push(n);
      }
      return false;
    };
    data.forEach((row, i) => {
      const s = nameOf(row[source]);
      const t = nameOf(row[target]);
      const v = toNumber(row[value]);
      if (s === null || t === null || s === t || v === null || v <= 0) return;
      if (reaches(t, s)) return;
      if (!next.has(s)) next.set(s, new Set());
      next.get(s)!.add(t);
      flows.push({ row: i, source: s, target: t, value: v });
    });
    const byName = new Map<string, SankeyNodeValues>();
    const node = (name: string) => {
      let n = byName.get(name);
      if (!n) {
        const i = byName.size;
        const color: ChartColor = i < CHART_SLOTS ? ((i + 1) as ChartColor) : "other";
        n = { name, color, colorVar: chartColorVar(color), in: 0, out: 0 };
        byName.set(name, n);
      }
      return n;
    };
    for (const flow of flows) {
      node(flow.source).out += flow.value;
      node(flow.target).in += flow.value;
    }
    return { nodes: [...byName.values()], flows };
  });
}

/** Draws `sankey` specs. */
export const sankeyRenderer: ChartRenderer<SankeyChartSpec> = {
  structureOf: () => "sankey",
  create: createSankey,
};

/** A node as Unovis is given it. */
interface SankeyNodeDatum {
  id: string;
  label: string;
  colorVar: string;
  values: SankeyNodeValues;
}

/** A flow as Unovis is given it: its place among the steps, too. */
interface SankeyLinkDatum {
  id: string;
  source: string;
  target: string;
  value: number;
  colorVar: string;
  step: number;
}

/** A drawn link, as Unovis' layout leaves it: its ends and where it meets them. */
interface LaidLink extends SankeyLinkDatum {
  y0: number;
  y1: number;
  source: string & { x1: number };
  target: string & { x0: number };
}

/** The stylesheet's hooks (`styles/custom.css`): ours, unhashed, on Unovis' own groups. */
const S = {
  link: "chart__sankey-link",
  node: "chart__sankey-node",
  /** A node's name, which may lie over the flows into it. */
  label: "chart__sankey-label",
  /** Where a held readout is placed: the middle of a flow. */
  anchor: "chart__sankey-anchor",
} as const;

/**
 * Unovis' Sankey, with a class of ours on each flow, node and name, and an anchor
 * at each flow's middle for a held readout to sit by: a flow's band can span
 * the plot, and a readout centred on all of it would cover it.
 */
class ChartSankey extends Sankey<SankeyNodeDatum, SankeyLinkDatum> {
  // No static fields here: one that reads Sankey (its selectors, say) is code
  // a bundler must run, so it would keep Unovis' Sankey, and d3-sankey behind
  // it, in every bundle that imports charts-core, Sankey or not.

  override _render(customDuration?: number): void {
    super._render(customDuration);
    this.g.selectAll(`.${Sankey.selectors.nodeGroup}`).classed(S.node, true);
    this.g.selectAll(`.${Sankey.selectors.label}`).classed(S.label, true);
    this.g
      .selectAll<SVGGElement, LaidLink>(`.${Sankey.selectors.link}`)
      .classed(S.link, true)
      .each(function (d) {
        const g = this as SVGGElement;
        const anchor =
          g.querySelector(`.${S.anchor}`) ??
          g.appendChild(g.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "circle"));
        anchor.setAttribute("class", S.anchor);
        // Half a pixel, not 0: Firefox and WebKit give a circle of no size
        // the bounding box of its group's origin, so a readout held by it
        // would sit there. It has no fill, so nothing shows.
        anchor.setAttribute("r", "0.5");
        const x =
          ((d.source as unknown as { x1: number }).x1 +
            (d.target as unknown as { x0: number }).x0) /
          2;
        anchor.setAttribute("cx", `${Math.round(x * 100) / 100}`);
        anchor.setAttribute("cy", `${Math.round(((d.y0 + d.y1) / 2) * 100) / 100}`);
      });
  }
}

function buildSankey(element: HTMLElement, spec: SankeyChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const labels = { ...SANKEY_LABELS, ...spec.labels };
  const valueLabel = spec.valueLabel ?? spec.value;
  const { nodes, flows } = sankeyLayout(spec.data, spec.source, spec.target, spec.value);
  const byName = new Map(nodes.map((n) => [n.name, n]));
  const graph = {
    nodes: nodes.map(
      (n): SankeyNodeDatum => ({ id: n.name, label: n.name, colorVar: n.colorVar, values: n }),
    ),
    links: flows.map(
      (f, step): SankeyLinkDatum => ({
        id: `${f.row}`,
        source: f.source,
        target: f.target,
        value: f.value,
        colorVar: byName.get(f.source)!.colorVar,
        step,
      }),
    ),
  };
  const text = (v: number) => formatValue(v, spec.valueFormat, spec.locale);

  const order = spec.nodeOrder ? new Map(spec.nodeOrder.map((name, i) => [String(name), i])) : null;
  const seen = new Map(nodes.map((n, i) => [n.name, i]));
  // Listed names first, in the list's order; the rest after, as first seen.
  const rank = (name: string) => order?.get(name) ?? (order?.size ?? 0) + (seen.get(name) ?? 0);

  const sankey = {
    id: (d: { id: string }) => d.id,
    nodeColor: (d: SankeyNodeDatum) => d.colorVar,
    linkColor: (d: SankeyLinkDatum) => d.colorVar,
    linkValue: (d: SankeyLinkDatum) => d.value,
    label: (d: SankeyNodeDatum) => d.label,
    iterations: SANKEY_ITERATIONS,
    // With an order, each column keeps it; without one, `undefined` lets the
    // layout order the column, which it does the same way every time.
    nodeSort: order
      ? (a: SankeyNodeDatum, b: SankeyNodeDatum) => rank(a.id) - rank(b.id)
      : undefined,
    nodeWidth: NODE_WIDTH,
    nodePadding: theme.space4,
    // Many nodes in a column: their padding gives way before the nodes do.
    nodeAdaptivePadding: true,
    labelFontSize: theme.captionSize,
    subLabelFontSize: theme.captionSize,
    // A name too long for the room is cut at its end, the way every chart
    // cuts one, and in full under the pointer. The cap is the most room a
    // side's names may take; Unovis' own is a sixth of the plot, which cuts
    // short names on a narrow one.
    labelMaxWidth: theme.captionSize * 10,
    labelTrimMode: TrimMode.End,
    enableZoom: false,
    duration: duration(),
  };

  const nodeRows = (n: SankeyNodeValues): ReadoutRow[] => {
    const rows: ReadoutRow[] = [];
    if (n.in > 0)
      rows.push({ label: labels.in, value: text(n.in), colorVar: n.colorVar, shape: "rect" });
    if (n.out > 0)
      rows.push({ label: labels.out, value: text(n.out), colorVar: n.colorVar, shape: "rect" });
    return rows;
  };
  const flowTitle = (f: { source: string; target: string }) => `${f.source} → ${f.target}`;
  const flowRows = (f: { value: number; colorVar: string }): ReadoutRow[] => [
    { label: valueLabel, value: text(f.value), colorVar: f.colorVar, shape: "rect" },
  ];
  // A flow's ends, by name: Unovis replaces them with its node objects.
  const endName = (end: unknown) =>
    typeof end === "string" ? end : String((end as { id?: unknown })?.id ?? "");

  const tooltip =
    (spec.tooltip ?? true)
      ? {
          // A flow is a wide band: the readout follows the pointer along it.
          followCursor: true,
          triggers: {
            [Sankey.selectors.node]: (d: SankeyNodeDatum) =>
              readoutElement(doc, d.label, nodeRows(d.values)),
            [Sankey.selectors.link]: (d: SankeyLinkDatum) => {
              const f = { source: endName(d.source), target: endName(d.target) };
              return readoutElement(doc, flowTitle(f), flowRows(d));
            },
          },
        }
      : undefined;

  return { graph, sankey, tooltip, flowTitle, flowRows };
}

function createSankey(
  element: HTMLElement,
  first: SankeyChartSpec,
): ChartInstance<SankeyChartSpec> {
  const doc = element.ownerDocument;
  let built = buildSankey(element, first);
  const sankey = new ChartSankey(built.sankey as never);
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer(
      element,
      { height: first.height, ...FIRST_FRAME, component: part(sankey), tooltip } as never,
      built.graph as never,
    ),
  );

  /** A flow's group: the one d3 bound to its step. */
  const linkOf = (step: number) =>
    [...element.querySelectorAll(`.${S.link}`)].find(
      (el) => (boundDatum(el) as SankeyLinkDatum | undefined)?.step === step,
    );
  const flowOf = (step: number) => built.graph.links[step]!;

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.graph.links.length : 0;
    },
    show(i) {
      const flow = flowOf(i);
      const link = linkOf(i);
      const anchor = link?.querySelector(`.${S.anchor}`) ?? link;
      const title = built.flowTitle(flow);
      if (anchor) tooltip?.hold(readoutElement(doc, title, built.flowRows(flow)), anchor);
      markActive(element, link ?? null);
      return readoutText(title, built.flowRows(flow));
    },
    stepAt(target) {
      const link = target instanceof Element ? target.closest(`.${S.link}`) : null;
      return link ? (boundDatum(link) as SankeyLinkDatum | undefined)?.step : undefined;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "sankey",
    interaction,
    // No legend entries to pick out: every node is named on the plot.
    highlight() {},
    update(spec) {
      built = buildSankey(element, spec);
      sankey.setConfig(built.sankey as never);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: part(sankey), tooltip } as never,
        true,
      );
      container.setData(built.graph as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
