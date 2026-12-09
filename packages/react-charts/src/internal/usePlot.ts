import { useEffect, useRef } from "react";
import { mountChart, type ChartRenderer, type MountedChart } from "@ui-organized/charts-core";

/**
 * Hand the plot box to charts-core once the component is in the browser, and
 * pass it every new spec after that.
 *
 * Nothing is drawn during a server render or the first client render: the box
 * is empty at its fixed height, so hydration matches and the page does not
 * move when the chart appears. Svelte, Vue and Angular do the same from their
 * own mount hooks, which is why the plot is the same DOM in all four.
 *
 * `renderer` is read once, at mount: a component draws one kind all its life.
 */
export function usePlot<S>(spec: S, renderer: ChartRenderer<S>) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<MountedChart<S> | null>(null);
  const latest = useRef(spec);
  latest.current = spec;
  const drawWith = useRef(renderer).current;

  useEffect(() => {
    if (!ref.current) return;
    chart.current = mountChart(ref.current, latest.current, drawWith);
    return () => {
      chart.current?.destroy();
      chart.current = null;
    };
  }, [drawWith]);

  // Runs after the mount effect on the first commit too; the first update is
  // skipped because the mount just drew this very spec.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    chart.current?.update(spec);
  }, [spec]);

  return ref;
}
