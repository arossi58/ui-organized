<!-- Line, area and bar share everything but the marks; this is that everything. React's XYChart is the twin. -->
<script lang="ts">
  import { untrack } from "svelte";
  import {
    CHART_HEIGHT,
    chartTable,
    legendItems as toLegendItems,
    resolveSeries,
    showLegend,
    toggleHidden,
    type ChartBarLayout,
    type ChartCurve,
    type ChartOrientation,
    type ChartView,
    type XYChartSpec,
  } from "@ui-organized/charts-core";
  import type { XYChartProps } from "../types.js";
  import ChartFrame from "./ChartFrame.svelte";

  interface Props extends XYChartProps {
    kind: "line" | "area" | "bar";
    curve?: ChartCurve;
    layout?: ChartBarLayout;
    orientation?: ChartOrientation;
  }

  let {
    kind,
    data,
    index,
    indexLabel,
    series,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    indexFormat,
    yDomain,
    grid,
    curve,
    layout,
    orientation,
    legend = "auto",
    view = $bindable(),
    defaultView = "chart",
    onViewChange,
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...frame
  }: Props = $props();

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

  const resolved = $derived(resolveSeries(series, hidden));
  const spec = $derived<XYChartSpec>({
    kind,
    data,
    index,
    series,
    hidden,
    height,
    indexFormat,
    valueFormat,
    locale,
    tooltip,
    curve,
    layout,
    orientation,
    yDomain,
    grid,
  });
  const table = $derived(
    chartTable(data, index, resolved, { indexLabel: indexLabel ?? index, valueFormat, indexFormat, locale }),
  );
  const items = $derived(showLegend(legend, series.length) ? toLegendItems(resolved, kind) : null);
</script>

<ChartFrame
  {...frame}
  {kind}
  {spec}
  {height}
  view={shownView}
  onViewChange={setView}
  legendItems={items}
  onLegendToggle={(key) => setHidden(toggleHidden(series, hidden, key))}
  {table}
  isEmpty={data.length === 0}
/>
