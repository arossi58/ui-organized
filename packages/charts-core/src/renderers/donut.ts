/** Donut charts: one SingleContainer holding a Donut, with slice-by-slice readouts. */
import { SingleContainer } from "@unovis/ts/containers/single-container";
import { Donut } from "@unovis/ts/components/donut";
import { Tooltip } from "@unovis/ts/components/tooltip";

import { formatValue } from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readChartTheme } from "../theme.js";
import { readoutElement } from "../readout.js";
import { donutCategories, type DonutCategory } from "../series.js";
import type { ChartInstance, ChartRenderer } from "../renderer.js";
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
  const tooltip =
    (spec.tooltip ?? true)
      ? {
          triggers: {
            [Donut.selectors.segment]: (d: { data: DonutCategory }) => {
              const c = d.data;
              const value = formatValue(c.value, spec.valueFormat, spec.locale);
              return readoutElement(doc, null, [
                {
                  label: total ? `${c.label}, ${share.format(c.value / total)}` : c.label,
                  value,
                  colorVar: c.colorVar,
                  shape: "rect",
                },
              ]);
            },
          },
        }
      : undefined;
  return { categories, donut, tooltip };
}

function createDonut(element: HTMLElement, first: DonutChartSpec): ChartInstance<DonutChartSpec> {
  let built = buildDonut(element, first);
  const donut = part(new Donut<DonutCategory>(built.donut as never));
  let tooltip = built.tooltip ? part(new Tooltip(built.tooltip as never)) : undefined;
  const container = holder(
    new SingleContainer<DonutCategory[]>(
      element,
      { height: first.height, ...FIRST_FRAME, component: donut, tooltip } as never,
      built.categories,
    ),
  );
  return {
    structure: "donut",
    update(spec) {
      built = buildDonut(element, spec);
      donut.setConfig(built.donut as never);
      tooltip?.destroy();
      tooltip = built.tooltip ? part(new Tooltip(built.tooltip as never)) : undefined;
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
