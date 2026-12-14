# @ui-organized/svelte-charts

Svelte charts for the ui-organized design system: `LineChart`, `AreaChart`,
`BarChart`, `DonutChart`, `ScatterChart`, `DotChart`, `ComposedChart`,
`WaterfallChart`, `FunnelChart`, `CandlestickChart`, `DistributionChart`,
`MapChart`, `RadarChart`, `RadialChart`, `GaugeChart`, `HistogramChart`,
`SankeyChart`, `TreeChart`, `NetworkChart`, `HeatmapChart`, `WaffleChart`,
`GanttChart`, `TreemapChart`, `SunburstChart`, `MarimekkoChart` and `Sparkline`,
drawn by [Unovis](https://unovis.dev) through
[`@ui-organized/charts-core`](../charts-core). The same components, props and
markup as [`@ui-organized/react-charts`](../react-charts).

## Install

```bash
pnpm add @ui-organized/svelte-charts @ui-organized/svelte @ui-organized/tokens
```

`@ui-organized/svelte` is a **peer**, as with the data table.

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/svelte/styles.css";
import "@ui-organized/svelte-charts/styles.css";
```

A `MapChart` takes its shapes as TopoJSON in `topology`.
`@ui-organized/charts-core/maps` has the world's countries and the US states;
with pnpm, add `@ui-organized/charts-core` to your dependencies to import it.

## Use

```svelte
<script lang="ts">
  import { LineChart } from "@ui-organized/svelte-charts";

  let hidden = $state<string[]>([]);
  const data = [
    { month: "Jan", revenue: 12_400, refunds: 800 },
    { month: "Feb", revenue: 14_800, refunds: 950 },
  ];
</script>

<LineChart
  label="Revenue by month"
  {data}
  index="month"
  series={[
    { key: "revenue", label: "Revenue" },
    { key: "refunds", label: "Refunds" },
  ]}
  bind:hiddenSeries={hidden}
/>
```

`hiddenSeries` and `view` are bindable, with `defaultHiddenSeries`,
`defaultView` and `onHiddenSeriesChange` / `onViewChange` beside them.
`description` and `empty` take a string or a snippet. CHARTS.md in the
repository explains how the charts are built.
