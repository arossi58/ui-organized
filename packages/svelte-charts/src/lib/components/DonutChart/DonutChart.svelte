<!-- Parts of one whole, as slices of a ring. React's DonutChart renders the same markup. -->
<script lang="ts">
  import { untrack } from "svelte";
  import {
    CHART_HEIGHT,
    OTHER_LABEL,
    donutCategories,
    donutTable,
    legendItems as toLegendItems,
    showLegend,
    type ChartView,
    type DonutChartSpec,
  } from "@ui-organized/charts-core";
  import ChartFrame from "../../internal/ChartFrame.svelte";
  import type { DonutChartProps } from "../../types.js";

  let {
    data,
    index,
    value,
    indexLabel,
    valueLabel,
    centerLabel,
    centerValue,
    otherLabel = OTHER_LABEL,
    hiddenSeries = $bindable(),
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    legend = "auto",
    view = $bindable(),
    defaultView = "chart",
    onViewChange,
    valueFormat,
    locale,
    tooltip,
    height = CHART_HEIGHT,
    ...frame
  }: DonutChartProps = $props();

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

  const categories = $derived(donutCategories(data, index, value, hidden, otherLabel));
  const spec = $derived<DonutChartSpec>({
    kind: "donut",
    data,
    index,
    value,
    hidden,
    height,
    centerLabel,
    centerValue,
    otherLabel,
    valueFormat,
    locale,
    tooltip,
  });
  const table = $derived(
    donutTable(categories, { indexLabel: indexLabel ?? index, valueLabel: valueLabel ?? value, valueFormat, locale }),
  );
  const items = $derived(showLegend(legend, categories.length) ? toLegendItems(categories, "donut") : null);

  function toggle(key: string) {
    if (hidden.includes(key)) return setHidden(hidden.filter((k) => k !== key));
    if (categories.filter((c) => !c.hidden).length > 1) setHidden([...hidden, key]);
  }
</script>

<ChartFrame
  {...frame}
  kind="donut"
  {spec}
  {height}
  view={shownView}
  onViewChange={setView}
  legendItems={items}
  onLegendToggle={toggle}
  {table}
  isEmpty={data.length === 0}
/>
