/**
 * Sunbursts: parts of a whole, and the parts of those, as rings of arcs whose
 * sweeps are their values, the top level innermost. One SingleContainer
 * holding our own `SunburstArcs` (`custom/sunburst.ts`), with a readout per
 * arc.
 *
 * Every arc takes its top-level branch's colour, so a branch reads as one
 * colour fanning outwards, each arc apart from the next by a 2px gap. The
 * pointer reads an arc; the keyboard steps through every node in the table's
 * order, a parent's step picking out everything outside it in its sweep.
 */
import { SingleContainer } from "@unovis/ts/containers/single-container";

import type { HierarchyMark } from "../custom/hierarchy-nodes.js";
import {
  SUNBURST_SELECTORS as S,
  SunburstArcs,
  type SunburstArcsConfigInterface,
} from "../custom/sunburst.js";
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

export interface SunburstChartSpec extends HierarchyChartSpecBase {
  kind: "sunburst";
}

/** Draws `sunburst` specs. */
export const sunburstRenderer: ChartRenderer<SunburstChartSpec> = {
  structureOf: () => "sunburst",
  create: createSunburst,
};

/** The node a drawn element belongs to: the datum d3 bound to its group. */
function keyOf(el: Element | null): string | undefined {
  const node = el?.closest(`.${S.node}`);
  const d = node
    ? (boundDatum(node) as { data?: { mark?: HierarchyMark } } | undefined)
    : undefined;
  return d?.data?.mark?.key;
}

function buildSunburst(element: HTMLElement, spec: SunburstChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const view = hierarchyView(spec, spec.hidden);
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const family = style?.fontFamily || "sans-serif";
  // Measured in the weight the stylesheet draws names in, which a theme sets.
  const weight = style?.getPropertyValue("--type-weight-body-emphasis").trim() || "600";
  const marks = hierarchyMarks(view, { labels: spec.labels ?? true });
  const arcs: SunburstArcsConfigInterface = {
    total: view.total,
    hole: 0.3,
    padding: theme.space1,
    labelFont: `${weight} ${theme.captionSize}px ${family}`,
    labelSize: theme.captionSize,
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
      ? { triggers: { [S.arc]: (_: unknown, i: number, els: Element[]) => content(els[i]!) } }
      : undefined;
  return { view, marks, arcs, tooltip, byKey, readout };
}

function createSunburst(
  element: HTMLElement,
  first: SunburstChartSpec,
): ChartInstance<SunburstChartSpec> {
  const doc = element.ownerDocument;
  let built = buildSunburst(element, first);
  const component = new SunburstArcs(built.arcs);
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
      const anchor = group?.querySelector(`.${S.arc}`) ?? group;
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
    structure: "sunburst",
    interaction,
    highlight(key) {
      const shown = key !== null && built.view.branches.some((b) => b.key === key && !b.hidden);
      muteAllBut(element, shown ? key : null);
    },
    update(spec) {
      built = buildSunburst(element, spec);
      component.setConfig(built.arcs);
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
