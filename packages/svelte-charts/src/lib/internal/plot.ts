import { mountChart, type ChartSpec } from "@ui-organized/charts-core";

/**
 * `use:plot={spec}`: hand the plot box to charts-core.
 *
 * An action runs only in the browser, after the element is in the document,
 * so a server render leaves the box empty at its height, exactly as React's
 * `usePlot` does. That is what makes the plot the same DOM in every library:
 * charts-core draws it, never the adapter.
 */
export function plot(node: HTMLElement, spec: ChartSpec) {
  const chart = mountChart(node, spec);
  return {
    update(next: ChartSpec) {
      chart.update(next);
    },
    destroy() {
      chart.destroy();
    },
  };
}
