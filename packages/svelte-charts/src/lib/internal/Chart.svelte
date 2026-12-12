<!-- Every framed chart: the state it holds (hidden series, chart or table view), its model and its frame. React's internal Chart is the twin. -->
<script lang="ts" generics="I, S">
  import { untrack } from "svelte";
  import type { ChartView } from "@ui-organized/charts-core";
  import type { ChartProps } from "./chart-props.js";
  import ChartFrame from "./ChartFrame.svelte";

  let {
    kind,
    build,
    renderer,
    input,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    view = $bindable(),
    defaultView = "chart",
    onViewChange,
    ...frame
  }: ChartProps<I, S> = $props();

  // Held here until a parent binds or passes the value; then the parent's wins.
  // `default*` are initial values by definition: read once, on purpose.
  let ownHidden = $state<readonly string[]>(untrack(() => defaultHiddenSeries));
  let ownView = $state<ChartView>(untrack(() => defaultView));
  const hidden = $derived(hiddenSeries ?? ownHidden);
  const shownView = $derived(view ?? ownView);

  function setHidden(next: string[]) {
    if (hiddenSeries === undefined) ownHidden = next;
    else hiddenSeries = next;
    onHiddenSeriesChange?.(next);
  }
  function setView(next: ChartView) {
    if (view === undefined) ownView = next;
    else view = next;
    onViewChange?.(next);
  }

  const model = $derived(build(input, hidden));
</script>

<ChartFrame
  {...frame}
  {kind}
  spec={model.spec}
  {renderer}
  height={model.height}
  view={shownView}
  onViewChange={setView}
  legendItems={model.legendItems}
  onLegendToggle={(key) => {
    const next = model.nextHidden(key);
    if (next) setHidden(next);
  }}
  scale={model.scale}
  table={model.table}
  isEmpty={model.isEmpty}
  readouts={model.readouts}
/>
