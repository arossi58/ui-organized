import { onBeforeUnmount, onMounted, ref, watch, type Ref } from "vue";
import { mountChart, type ChartRenderer, type MountedChart } from "@ui-organized/charts-core";

/**
 * Hand the plot box to charts-core once mounted, and every new spec after.
 * `onMounted` never runs on the server, so a server render leaves the box empty
 * at its height, exactly as React's and Svelte's do. The renderer is read once,
 * at mount: a component draws one kind all its life.
 */
export function usePlot<S>(spec: Ref<S>, renderer: ChartRenderer<S>) {
  const el = ref<HTMLElement | null>(null);
  let chart: MountedChart<S> | null = null;
  onMounted(() => {
    if (el.value) chart = mountChart(el.value, spec.value, renderer);
  });
  watch(spec, (next) => chart?.update(next));
  onBeforeUnmount(() => {
    chart?.destroy();
    chart = null;
  });
  return el;
}
