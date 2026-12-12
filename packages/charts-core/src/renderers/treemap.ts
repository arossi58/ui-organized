/**
 * Treemaps: parts of a whole, and the parts of those, as tiles whose areas
 * are their values. One SingleContainer holding our own `TreemapTiles`
 * (`custom/treemap.ts`), with a readout per tile.
 *
 * Every tile takes its top-level branch's colour, so a branch reads as one
 * colour made of parts, each apart by a 2px gap. The pointer reads a tile, or
 * with `nested` a parent's strip; the keyboard steps through every node in the
 * table's order, a parent's step picking out everything under it.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";

import { TreemapTiles, type TreemapTilesConfigInterface } from "../custom/treemap.js";
import type { HierarchyMark } from "../custom/hierarchy-nodes.js";
import { formatValue } from "../format.js";
import { readoutElement, readoutText } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { readChartTheme } from "../theme.js";
import { HeldTooltip } from "./held-tooltip.js";
import {
  hierarchyMarks,
  hierarchyReadout,
  hierarchyView,
  markSubtree,
  type HierarchyChartSpecBase,
  type HierarchyItem,
} from "./hierarchy-parts.js";
import { boundDatum, muteAllBut } from "./mark-state.js";
import { duration, FIRST_FRAME, holder } from "./shared.js";

export interface TreemapChartSpec extends HierarchyChartSpecBase {
  kind: "treemap";
  /**
   * A strip across the top of each parent's area with its name, its children
   * below, so nesting under the top level reads too. Off by default.
   */
  nested?: boolean;
}

/** Draws `treemap` specs. */
export const treemapRenderer: ChartRenderer<TreemapChartSpec> = {
  structureOf: () => "treemap",
  create: createTreemap,
};

const S = TreemapTiles.selectors;

/** The node a drawn element belongs to: the datum d3 bound to its group. */
function keyOf(el: Element | null): string | undefined {
  const node = el?.closest(`.${S.node}`);
  const d = node
    ? (boundDatum(node) as { data?: { mark?: HierarchyMark } } | undefined)
    : undefined;
  return d?.data?.mark?.key;
}

function buildTreemap(element: HTMLElement, spec: TreemapChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const view = hierarchyView(spec, spec.hidden);
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const family = style?.fontFamily || "sans-serif";
  // Measured in the weights the stylesheet draws them in, which a theme sets.
  const weight = (token: string, fallback: number) =>
    style?.getPropertyValue(token).trim() || String(fallback);
  const marks = hierarchyMarks(view, {
    labels: spec.labels ?? true,
    detail: (item) => formatValue(item.value, spec.valueFormat, spec.locale),
  });
  const tiles: TreemapTilesConfigInterface = {
    total: view.total,
    nested: spec.nested ?? false,
    gap: 2,
    padding: theme.space1,
    radius: theme.donutRadius,
    // Names are drawn at the emphasis weight, values at the default.
    labelFont: `${weight("--type-weight-body-emphasis", 600)} ${theme.captionSize}px ${family}`,
    detailFont: `${weight("--type-weight-body-default", 500)} ${theme.captionSize}px ${family}`,
    labelSize: theme.captionSize,
    headerSize: theme.captionSize + theme.space1 * 2,
  };
  const byKey = new Map(view.steps.map((item, i) => [item.name, { item, step: i }] as const));
  const readout = (item: HierarchyItem) => hierarchyReadout(item, spec);
  const content = (el: Element) => {
    const found = byKey.get(keyOf(el) ?? "");
    if (!found) return null;
    const { title, rows } = readout(found.item);
    return readoutElement(doc, title, rows);
  };
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          triggers: {
            [S.tile]: (_: unknown, i: number, els: Element[]) => content(els[i]!),
            [S.header]: (_: unknown, i: number, els: Element[]) => content(els[i]!),
          },
        }
      : undefined;
  return { view, marks, tiles, tooltip, byKey, readout };
}

function createTreemap(
  element: HTMLElement,
  first: TreemapChartSpec,
): ChartInstance<TreemapChartSpec> {
  const doc = element.ownerDocument;
  let built = buildTreemap(element, first);
  const component = new TreemapTiles(built.tiles);
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<HierarchyMark[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component, tooltip } as never,
      built.marks,
    ),
  );

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.view.steps.length : 0;
    },
    show(i) {
      const item = built.view.steps[i]!;
      const { title, rows } = built.readout(item);
      const group = component.nodeElement(item.name);
      // A tile's own rect, or a parent's outline: either covers what it is.
      const anchor = group?.querySelector(`.${S.tile}, .${S.area}`) ?? group;
      if (anchor) tooltip?.hold(readoutElement(doc, title, rows), anchor);
      markSubtree(element, component.subtreeElements(item.name));
      return readoutText(title, rows);
    },
    stepAt(target) {
      const key = keyOf(target instanceof Element ? target : null);
      return key === undefined ? undefined : built.byKey.get(key)?.step;
    },
    clear() {
      tooltip?.release();
      markSubtree(element, []);
    },
  };

  return {
    structure: "treemap",
    interaction,
    highlight(key) {
      const shown = key !== null && built.view.branches.some((b) => b.key === key && !b.hidden);
      muteAllBut(element, shown ? key : null);
    },
    update(spec) {
      built = buildTreemap(element, spec);
      component.setConfig(built.tiles);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component, tooltip } as never,
        true,
      );
      container.setData(built.marks as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
