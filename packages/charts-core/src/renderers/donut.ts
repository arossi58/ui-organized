/** Donut charts: one SingleContainer holding a Donut, with slice-by-slice readouts. */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { Donut } from "@unovis/ts/components/donut";

import { formatValue } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readChartTheme } from "../theme.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import { donutCategories, type DonutCategory } from "../series.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive, muteOthers } from "./mark-state.js";
import { duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

export interface DonutChartSpec extends ChartSpecBase {
  kind: "donut";
  /** The field naming each slice. */
  index: string;
  /** The field holding each slice's size. */
  value: string;
  hidden?: readonly string[];
  /** Text in the hole: a label, and the value it names. */
  centerLabel?: string;
  centerValue?: string;
  otherLabel?: string;
}

/** Draws `donut` specs. */
export const donutRenderer: ChartRenderer<DonutChartSpec> = {
  structureOf: () => "donut",
  create: createDonut,
};

function buildDonut(element: HTMLElement, spec: DonutChartSpec) {
  const doc = element.ownerDocument;
  const categories = donutCategories(
    spec.data,
    spec.index,
    spec.value,
    spec.hidden,
    spec.otherLabel,
  );
  const total = categories.filter((c) => !c.hidden).reduce((sum, c) => sum + c.value, 0);
  const share = new Intl.NumberFormat(spec.locale, { style: "percent", maximumFractionDigits: 1 });
  const donut = {
    // A hidden slice is drawn at zero rather than dropped, so every other
    // slice keeps its datum, and therefore its colour.
    value: (c: DonutCategory) => (c.hidden ? 0 : c.value),
    color: (c: DonutCategory) => c.colorVar,
    id: (c: DonutCategory) => c.key,
    arcWidth: CHART_MARKS.donutArcWidth,
    padAngle: CHART_MARKS.donutPadAngle,
    cornerRadius: readChartTheme(element).donutRadius,
    showEmptySegments: false,
    centralLabel: spec.centerValue,
    centralSubLabel: spec.centerLabel,
  };
  const row = (c: DonutCategory): ReadoutRow => ({
    label: total ? `${c.label}, ${share.format(c.value / total)}` : c.label,
    value: formatValue(c.value, spec.valueFormat, spec.locale),
    colorVar: c.colorVar,
    shape: "rect",
  });
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          triggers: {
            [Donut.selectors.segment]: (d: { data: DonutCategory }) =>
              readoutElement(doc, null, [row(d.data)]),
          },
        }
      : undefined;
  // The keyboard steps through the slices drawn, in the table's order.
  const steps = categories.filter((c) => !c.hidden);
  return { categories, donut, tooltip, steps, row };
}

function createDonut(element: HTMLElement, first: DonutChartSpec): ChartInstance<DonutChartSpec> {
  const doc = element.ownerDocument;
  let built = buildDonut(element, first);
  const donut = part(new Donut<DonutCategory>(built.donut as never));
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const container = holder(
    new SingleContainer<DonutCategory[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: donut, tooltip } as never,
      built.categories,
    ),
  );

  /** A slice's path: the one d3 bound to that category. */
  const sliceOf = (key: string) =>
    [...element.querySelectorAll(`.${Donut.selectors.segment}`)].find(
      (el) => (boundDatum(el) as { data?: DonutCategory } | undefined)?.data?.key === key,
    );

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.steps.length : 0;
    },
    show(i) {
      const category = built.steps[i]!;
      const slice = sliceOf(category.key);
      if (slice) tooltip?.hold(readoutElement(doc, null, [built.row(category)]), slice);
      markActive(element, slice ?? null);
      return readoutText(null, [built.row(category)]);
    },
    stepAt(target) {
      const slice =
        target instanceof Element ? target.closest(`.${Donut.selectors.segment}`) : null;
      const key = slice && (boundDatum(slice) as { data?: DonutCategory } | undefined)?.data?.key;
      const i = key ? built.steps.findIndex((c) => c.key === key) : -1;
      return i < 0 ? undefined : i;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "donut",
    interaction,
    highlight(key) {
      const shown = key !== null && built.steps.some((c) => c.key === key);
      muteOthers(
        element.querySelectorAll(`.${Donut.selectors.segment}`),
        shown ? (sliceOf(key) ?? null) : null,
      );
    },
    update(spec) {
      built = buildDonut(element, spec);
      donut.setConfig(built.donut as never);
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(
        { height: spec.height, duration: duration(), component: donut, tooltip } as never,
        true,
      );
      container.setData(built.categories as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
