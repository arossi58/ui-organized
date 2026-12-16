/**
 * Trees: one SingleContainer holding our own Tree (`custom/tree.ts`), laid
 * out by d3-hierarchy from flat rows (`hierarchy.ts`), with a readout per
 * node.
 *
 * Every node is the one palette slot, as a one-series chart's marks are, and
 * the links are hairlines in the axis colour: the shape is the data, so
 * nothing is coloured by depth or branch. The pointer reads the node it is
 * on, or the nearest within reach; the keyboard steps through the nodes depth
 * first, each before its children, in the table's order.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";

import { Tree, type TreeItem, type TreeOrientation, type TreePlaced } from "../custom/tree.js";
import { formatValue } from "../format.js";
import { hierarchyOf, type ChartHierarchy } from "../hierarchy.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { chartColorVar } from "../series.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { boundDatum, markActive } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

/** What a node's readout calls its parent and its level. */
export interface TreeLabels {
  parent: string;
  level: string;
}

export const TREE_LABELS: TreeLabels = { parent: "Parent", level: "Level" };

/** The class on the picked-out node's ancestors and the links leading to it (`styles/custom.css`). */
const PATH = "chart__tree-path";

/** Every node's colour: the first palette slot. */
export const TREE_COLOR = chartColorVar(1);

export interface TreeChartSpec extends ChartSpecBase {
  kind: "tree";
  /** The field naming each node. Names are unique. */
  index: string;
  /** The field naming each node's parent. Default `"parent"`; none makes a root. */
  parent?: string;
  /** A numeric field, for the readout and the table. A parent without one sums its children's. */
  value?: string;
  /** The value's name in the readout. By default the field's. */
  valueLabel?: string;
  /** `horizontal` (the default) runs the levels across; `vertical` is an org chart. */
  orientation?: TreeOrientation;
  labels?: Partial<TreeLabels>;
}

/** Draws `tree` specs. An org chart's boxes are other marks than a tree's dots. */
export const treeRenderer: ChartRenderer<TreeChartSpec> = {
  structureOf: (spec) => `tree:${spec.orientation ?? "horizontal"}`,
  create: createTree,
};

/** The rows as a hierarchy, worked out once per data array and fields. */
export function treeHierarchy(spec: Pick<TreeChartSpec, "data" | "index" | "parent" | "value">) {
  return cached(spec.data, `hierarchy:${spec.index}:${spec.parent ?? ""}:${spec.value ?? ""}`, () =>
    hierarchyOf(spec.data, { index: spec.index, parent: spec.parent, value: spec.value }),
  );
}

/** The hierarchy's nodes as the Tree draws them, depth first. */
function itemsOf(h: ChartHierarchy): TreeItem[] {
  return cached(h, "tree-items", () => {
    const items = h.nodes.map(
      (node, step): TreeItem => ({
        name: node.name,
        step,
        depth: node.depth,
        parent: null,
        children: [],
      }),
    );
    const byName = new Map(items.map((item) => [item.name, item]));
    for (const item of items) {
      const parent = h.byName.get(item.name)!.parent;
      if (!parent) continue;
      item.parent = byName.get(parent.name)!;
      item.parent.children.push(item);
    }
    return items;
  });
}

/** A node's readout rows: its parent, its level (1 for a root) and its value. */
export function treeRows(
  h: ChartHierarchy,
  step: number,
  spec: Pick<TreeChartSpec, "value" | "valueLabel" | "valueFormat" | "locale" | "orientation">,
  labels: TreeLabels,
): ReadoutRow[] {
  const node = h.nodes[step]!;
  const rows: ReadoutRow[] = [];
  if (node.parent) {
    rows.push({
      label: labels.parent,
      value: node.parent.name,
      colorVar: "transparent",
      shape: "point",
    });
  }
  rows.push({
    label: labels.level,
    value: formatValue(node.depth + 1, undefined, spec.locale),
    colorVar: "transparent",
    shape: "point",
  });
  if (spec.value !== undefined) {
    rows.push({
      label: spec.valueLabel ?? spec.value,
      value: formatValue(node.value, spec.valueFormat, spec.locale),
      colorVar: TREE_COLOR,
      shape: spec.orientation === "vertical" ? "rect" : "point",
    });
  }
  return rows;
}

function buildTree(element: HTMLElement, spec: TreeChartSpec) {
  const theme = readChartTheme(element);
  const h = treeHierarchy(spec);
  const items = itemsOf(h);
  const labels = { ...TREE_LABELS, ...spec.labels };
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";
  return {
    h,
    items,
    rows: (step: number) => treeRows(h, step, spec, labels),
    tree: {
      orientation: spec.orientation ?? "horizontal",
      // Names are drawn at the emphasis weight; measured a step heavier, so a
      // face that runs wide still fits.
      labelFont: `600 ${theme.textSize}px ${family}`,
      labelSize: theme.textSize,
      gap: theme.space2,
      spacing: theme.space4,
      radius: CHART_MARKS.pointRadius,
      boxRadius: theme.barRadius,
    },
    tooltip: spec.tooltip ?? true,
  };
}

function createTree(element: HTMLElement, first: TreeChartSpec): ChartInstance<TreeChartSpec> {
  const doc = element.ownerDocument;
  let built = buildTree(element, first);
  const tree = new Tree(built.tree);
  const makeTooltip = () => (built.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<TreeItem[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: part(tree), tooltip } as never,
      built.items,
    ),
  );

  const nodeSelector = `.${Tree.selectors.node}`;
  /** A node's group: the one d3 bound to its step. */
  const elementOf = (step: number) =>
    [...element.querySelectorAll(nodeSelector)].find(
      (el) => (boundDatum(el) as TreePlaced | undefined)?.item.step === step,
    );
  /** Where a readout sits: by the node's dot or box, not its name. */
  const anchorOf = (el: Element) =>
    el.querySelector(`.${Tree.selectors.dot}, .${Tree.selectors.box}`) ?? el;
  const readout = (step: number) =>
    readoutElement(doc, built.h.nodes[step]!.name, built.rows(step));

  // The node picked out, and its ancestors and the links that lead to it.
  const pick = (step: number | undefined) => {
    const el = step === undefined ? undefined : elementOf(step);
    markActive(element, el ?? null);
    const path = new Set<number>();
    for (
      let item = step === undefined ? undefined : built.items[step];
      item;
      item = item.parent ?? undefined
    ) {
      path.add(item.step);
    }
    for (const node of element.querySelectorAll(nodeSelector)) {
      const p = boundDatum(node) as TreePlaced | undefined;
      node.classList.toggle(PATH, p !== undefined && path.has(p.item.step) && p.item.step !== step);
    }
    for (const link of element.querySelectorAll(`.${Tree.selectors.link}`)) {
      const l = boundDatum(link) as { child: TreeItem } | undefined;
      link.classList.toggle(PATH, l !== undefined && path.has(l.child.step));
    }
  };

  // The step the keyboard or a pin is showing, which hover leaves alone, and
  // the node the pointer is reading.
  let shown: number | undefined;
  let hovered: number | undefined;
  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const step = tree.hit(event.clientX, event.clientY, CHART_MARKS.pointHitRadius)?.item.step;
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
      return tooltip ? built.items.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = elementOf(i);
      if (el) tooltip?.hold(readout(i), anchorOf(el));
      pick(i);
      return readoutText(built.h.nodes[i]!.name, built.rows(i));
    },
    stepAt(_target, point) {
      // A click pins what the pointer is reading, which need not be under it.
      // Read from the point: a tap moves no pointer first.
      const hit = point && tree.hit(point.clientX, point.clientY, CHART_MARKS.pointHitRadius);
      return hit ? hit.item.step : hovered;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      pick(undefined);
    },
  };

  return {
    structure: treeRenderer.structureOf(first),
    interaction,
    // One series: no legend entry to pick out.
    highlight() {},
    update(spec) {
      built = buildTree(element, spec);
      tree.setConfig(built.tree);
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: part(tree), tooltip } as never,
        true,
      );
      container.setData(built.items as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}
