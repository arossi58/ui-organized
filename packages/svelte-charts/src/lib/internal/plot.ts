import { mountChart, type ChartRenderer } from "@ui-organized/charts-core";

/** What `use:plot` takes: the spec to draw, and the renderer that draws its kind. */
export interface PlotParams {
  spec: unknown;
  renderer: ChartRenderer<unknown>;
}

/**
 * `use:plot={{ spec, renderer }}`: hand the plot box to charts-core.
 *
 * An action runs only in the browser, after the element is in the document,
 * so a server render leaves the box empty at its height, exactly as React's
 * `usePlot` does. That is what makes the plot the same DOM in every library:
 * charts-core draws it, never the adapter. The renderer is read once, at
 * mount: a component draws one kind all its life.
 */
export function plot(node: HTMLElement, { spec, renderer }: PlotParams) {
  const chart = mountChart(node, spec, renderer);
  return {
    update(next: PlotParams) {
      chart.update(next.spec);
    },
    destroy() {
      chart.destroy();
    },
  };
}
