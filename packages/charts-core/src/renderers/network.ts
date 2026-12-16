/**
 * Network charts: one SingleContainer holding our own Network
 * (`custom/network.ts`), laid out with d3-force, with a readout per node.
 *
 * The layout is run to the end at once, never animated: a fixed number of
 * ticks from d3-force's own starting spiral, with its randomness from a
 * seeded generator, so the same rows lay out the same way every time and in
 * every browser. It runs in a space of its own, worked out once per nodes and
 * links, and the plot stretches that space to its size; hiding a group takes
 * its nodes away and moves nothing else.
 *
 * Nodes take their group's slot; links are hairlines in the axis colour, a
 * little wider for a bigger `value`. The pointer reads the nearest node; the
 * keyboard steps through the nodes in the table's order, and picking one out
 * keeps it, its neighbours and the links between them, and sets the rest
 * back.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import {
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";

import {
  Network,
  type NetworkEdge,
  type NetworkNode,
  type NetworkPlaced,
} from "../custom/network.js";
import { formatValue } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { groupKey, pointGroups, toNumber, type ResolvedSeries } from "../series.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type { ChartDatum } from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { boundDatum, markActive } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

/** What a node's readout and the table call its link count and its neighbours. */
export interface NetworkLabels {
  links: string;
  linkedTo: string;
}

export const NETWORK_LABELS: NetworkLabels = { links: "Links", linkedTo: "Linked to" };

export interface NetworkChartSpec extends ChartSpecBase {
  kind: "network";
  /** The nodes, one row each (`data`), and the links between them, one row each. */
  links: readonly ChartDatum[];
  /** The node field holding each node's id, which its name and its links use. */
  index: string;
  /** The node field naming each node's group, which gives it its colour. */
  group?: string;
  /** The link fields naming each link's two ends, by id. */
  source: string;
  target: string;
  /** A link field holding how strong it is: a stronger link is drawn wider. */
  value?: string;
  /** The groups hidden from the legend. */
  hidden?: readonly string[];
  /** The group's name in the readout. By default the field's. */
  groupLabel?: string;
  /** The value's name in the table. By default the field's. */
  valueLabel?: string;
  /** The nodes' name in the legend, with no `group`. By default `index`. */
  indexLabel?: string;
  labels?: Partial<NetworkLabels>;
}

/** Draws `network` specs. */
export const networkRenderer: ChartRenderer<NetworkChartSpec> = {
  structureOf: () => "network",
  create: createNetwork,
};

/** How many ticks the layout runs: d3-force's own default cooling, to the end. */
export const NETWORK_TICKS = 300;

/**
 * A linear congruential generator, seeded, as d3-force's documentation
 * suggests for `randomSource`: the layout's only randomness, so it is the
 * same every run.
 */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (1664525 * s + 1013904223) % 4294967296) / 4294967296;
}

/** One link between two nodes the rows name, in the rows' order. */
export interface NetworkLink {
  /** Its row's position among the links. */
  row: number;
  source: number;
  target: number;
  value: number | null;
}

export interface NetworkLayout {
  /** Every node, in the rows' order: its id, row and place in the layout's space. */
  nodes: { id: string; row: number; x: number; y: number; degree: number }[];
  byId: ReadonlyMap<string, number>;
  /** The links drawn: both ends named, not the same node. */
  links: NetworkLink[];
  /** Each node's links, by node. */
  incident: number[][];
  extent: { x0: number; y0: number; x1: number; y1: number };
}

/**
 * The layout, once per node rows, link rows and fields. A node with no id,
 * or an id already taken, is left out; so is a link with an end no node
 * has, the same node at both ends, or between two nodes already linked,
 * either way round (the first row keeps it).
 */
export function networkLayout(
  nodes: readonly ChartDatum[],
  links: readonly ChartDatum[],
  fields: { index: string; source: string; target: string; value?: string },
): NetworkLayout {
  const { index, source, target, value } = fields;
  const perLinks = cached(
    nodes,
    `network:${index}:${source}:${target}:${value ?? ""}`,
    () => new WeakMap<object, NetworkLayout>(),
  );
  let layout = perLinks.get(links);
  if (!layout) perLinks.set(links, (layout = layOut(nodes, links, fields)));
  return layout;
}

function layOut(
  rows: readonly ChartDatum[],
  linkRows: readonly ChartDatum[],
  {
    index,
    source,
    target,
    value,
  }: { index: string; source: string; target: string; value?: string },
): NetworkLayout {
  const idOf = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
  const byId = new Map<string, number>();
  const nodes: NetworkLayout["nodes"] = [];
  rows.forEach((row, i) => {
    const id = idOf(row[index]);
    if (id === null || byId.has(id)) return;
    byId.set(id, nodes.length);
    nodes.push({ id, row: i, x: 0, y: 0, degree: 0 });
  });
  const links: NetworkLink[] = [];
  const incident: number[][] = nodes.map(() => []);
  const joined = new Set<string>();
  linkRows.forEach((row, i) => {
    const s = byId.get(idOf(row[source]) ?? "");
    const t = byId.get(idOf(row[target]) ?? "");
    if (s === undefined || t === undefined || s === t) return;
    const pair = s < t ? `${s}:${t}` : `${t}:${s}`;
    if (joined.has(pair)) return;
    joined.add(pair);
    incident[s]!.push(links.length);
    incident[t]!.push(links.length);
    links.push({
      row: i,
      source: s,
      target: t,
      value: value === undefined ? null : toNumber(row[value]),
    });
  });
  for (const [i, node] of nodes.entries()) node.degree = incident[i]!.length;

  // d3-force starts its own timer on creation; stopped at once, the layout
  // runs only on the ticks asked for here.
  const simNodes: SimulationNodeDatum[] = nodes.map(() => ({}));
  const simLinks: SimulationLinkDatum<SimulationNodeDatum>[] = links.map((l) => ({
    source: l.source,
    target: l.target,
  }));
  const simulation = forceSimulation(simNodes)
    .stop()
    .randomSource(seeded(0x5eed))
    .force("link", forceLink(simLinks))
    .force("charge", forceManyBody())
    // Pulled to the middle harder up and down than across, so the layout
    // comes out wider than tall, as most plots are.
    .force("x", forceX().strength(0.04))
    .force("y", forceY().strength(0.1));
  simulation.tick(NETWORK_TICKS);
  simulation.stop();

  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  simNodes.forEach((s, i) => {
    const node = nodes[i]!;
    // Rounded, so a layout is the same string in every engine.
    node.x = Math.round((s.x ?? 0) * 1000) / 1000;
    node.y = Math.round((s.y ?? 0) * 1000) / 1000;
    x0 = Math.min(x0, node.x);
    y0 = Math.min(y0, node.y);
    x1 = Math.max(x1, node.x);
    y1 = Math.max(y1, node.y);
  });
  return {
    nodes,
    byId,
    links,
    incident,
    extent: nodes.length ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: 0, y1: 0 },
  };
}

/** A network's groups, its fields' names and how each node reads. */
export function networkFields(spec: Omit<NetworkChartSpec, "kind">) {
  const layout = networkLayout(spec.data, spec.links, spec);
  const groups = pointGroups(
    spec.data,
    spec.group,
    { key: spec.index, label: spec.indexLabel ?? spec.index },
    spec.hidden,
  );
  const byKey = new Map(groups.map((g) => [g.key, g]));
  const groupOfRow = (row: ChartDatum): ResolvedSeries =>
    (spec.group === undefined ? groups[0] : byKey.get(groupKey(row, spec.group))) ?? groups[0]!;
  const groupOf = (i: number) => groupOfRow(spec.data[layout.nodes[i]!.row]!);
  const labels = { ...NETWORK_LABELS, ...spec.labels };
  const valueText = (v: number | null) => formatValue(v, spec.valueFormat, spec.locale);
  /** Each neighbour's id, with the link's value when there is one, in the links' order. */
  const neighbours = (i: number) =>
    layout.incident[i]!.map((l) => {
      const link = layout.links[l]!;
      const other = layout.nodes[link.source === i ? link.target : link.source]!.id;
      return spec.value === undefined ? other : `${other} (${valueText(link.value)})`;
    });
  /** The nodes drawn: every node in a shown group, in the rows' order. */
  const shown = layout.nodes.map((_, i) => i).filter((i) => !groupOf(i).hidden);
  const rows = (i: number): ReadoutRow[] => {
    const out: ReadoutRow[] = [];
    const g = groupOf(i);
    if (spec.group !== undefined) {
      out.push({
        label: spec.groupLabel ?? spec.group,
        value: g.label,
        colorVar: g.colorVar,
        shape: "point",
      });
    }
    out.push({
      label: labels.links,
      value: formatValue(layout.nodes[i]!.degree, undefined, spec.locale),
      colorVar: "transparent",
      shape: "point",
    });
    return out;
  };
  return { layout, groups, groupOf, labels, neighbours, shown, rows };
}

function buildNetwork(element: HTMLElement, spec: NetworkChartSpec) {
  const theme = readChartTheme(element);
  const fields = networkFields(spec);
  const { layout, groupOf, shown } = fields;
  const nodes: NetworkNode[] = layout.nodes.map((n, i) => ({
    id: n.id,
    step: -1,
    colorVar: groupOf(i).colorVar,
    degree: n.degree,
    x: n.x,
    y: n.y,
  }));
  const drawn = shown.map((i, step) => {
    nodes[i]!.step = step;
    return nodes[i]!;
  });
  // A stronger link is wider: 1px to 2.5px across the values given.
  const values = layout.links.map((l) => l.value).filter((v): v is number => v !== null);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const widthOf = (v: number | null) =>
    v === null || !(high > low) ? 1 : 1 + ((v - low) / (high - low)) * 1.5;
  const edges: NetworkEdge[] = layout.links.map((l) => ({
    key: `${l.row}`,
    source: nodes[l.source]!,
    target: nodes[l.target]!,
    width: Math.round(widthOf(l.value) * 100) / 100,
  }));
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  return {
    fields,
    drawn,
    /** Each drawn node's place in the layout, by step. */
    indexOf: shown,
    network: {
      edges: edges.filter((e) => e.source.step >= 0 && e.target.step >= 0),
      extent: layout.extent,
      every: nodes,
      labelFont: `600 ${theme.textSize}px ${family}`,
      labelSize: theme.textSize,
      gap: theme.space1,
      radius: CHART_MARKS.scatterPointSize / 2,
    },
    tooltip: spec.tooltip ?? true,
  };
}

/** The class on the picked-out node's neighbours and the links to them (`styles/custom.css`). */
const NEAR = "chart__network-near";

function createNetwork(
  element: HTMLElement,
  first: NetworkChartSpec,
): ChartInstance<NetworkChartSpec> {
  const doc = element.ownerDocument;
  let built = buildNetwork(element, first);
  const network = new Network(built.network);
  const makeTooltip = () => (built.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<NetworkNode[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: part(network), tooltip } as never,
      built.drawn,
    ),
  );

  const nodeSelector = `.${Network.selectors.node}`;
  const elementOf = (step: number) =>
    [...element.querySelectorAll(nodeSelector)].find(
      (el) => (boundDatum(el) as NetworkPlaced | undefined)?.node.step === step,
    );
  const anchorOf = (el: Element) => el.querySelector(`.${Network.selectors.dot}`) ?? el;
  const titleOf = (step: number) => built.drawn[step]!.id;
  const rowsOf = (step: number) => built.fields.rows(built.indexOf[step]!);
  const readout = (step: number) => readoutElement(doc, titleOf(step), rowsOf(step));

  // The node picked out, its neighbours and the links between them.
  const pick = (step: number | undefined) => {
    const el = step === undefined ? undefined : elementOf(step);
    markActive(element, el ?? null);
    const node = step === undefined ? undefined : built.drawn[step];
    const near = new Set<NetworkNode>();
    for (const link of element.querySelectorAll(`.${Network.selectors.link}`)) {
      const e = boundDatum(link) as NetworkEdge | undefined;
      const touches =
        node !== undefined && e !== undefined && (e.source === node || e.target === node);
      link.classList.toggle(NEAR, touches);
      if (touches) near.add(e.source === node ? e.target : e.source);
    }
    for (const g of element.querySelectorAll(nodeSelector)) {
      const p = boundDatum(g) as NetworkPlaced | undefined;
      g.classList.toggle(NEAR, p !== undefined && near.has(p.node));
    }
  };

  let shown: number | undefined;
  let hovered: number | undefined;
  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const step = network.hit(event.clientX, event.clientY, CHART_MARKS.pointHitRadius)?.node.step;
    if (step === hovered) return;
    hovered = step;
    const el = step === undefined ? undefined : elementOf(step);
    if (step !== undefined && el) {
      tooltip.render(readout(step));
      tooltip.placeByElement(anchorOf(el) as SVGElement);
    } else {
      tooltip.hide();
    }
    pick(step);
  };
  const onPointerLeave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    pick(undefined);
  };
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerleave", onPointerLeave);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.drawn.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = elementOf(i);
      if (el) tooltip?.hold(readout(i), anchorOf(el));
      pick(i);
      return readoutText(titleOf(i), rowsOf(i));
    },
    stepAt(_target, point) {
      // Read from the point: a tap moves no pointer first.
      const hit = point && network.hit(point.clientX, point.clientY, CHART_MARKS.pointHitRadius);
      return hit ? hit.node.step : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      pick(undefined);
    },
  };

  return {
    structure: "network",
    interaction,
    highlight(key) {
      // Every node outside the group whose legend entry is picked steps back,
      // with every link not inside it.
      const group = key === null ? undefined : built.fields.groups.find((g) => g.key === key);
      const keep = group && !group.hidden ? group : undefined;
      const inGroup = (n: NetworkNode) => built.fields.groupOf(built.indexOf[n.step]!) === keep;
      for (const g of element.querySelectorAll(nodeSelector)) {
        const p = boundDatum(g) as NetworkPlaced | undefined;
        g.classList.toggle(
          "chart__mark--muted",
          keep !== undefined && p !== undefined && !inGroup(p.node),
        );
      }
      for (const link of element.querySelectorAll(`.${Network.selectors.link}`)) {
        const e = boundDatum(link) as NetworkEdge | undefined;
        link.classList.toggle(
          "chart__mark--muted",
          keep !== undefined && e !== undefined && !(inGroup(e.source) && inGroup(e.target)),
        );
      }
    },
    update(spec) {
      built = buildNetwork(element, spec);
      network.setConfig(built.network);
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: part(network), tooltip } as never,
        true,
      );
      container.setData(built.drawn as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}
