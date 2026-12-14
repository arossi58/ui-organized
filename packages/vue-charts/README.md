# @ui-organized/vue-charts

Vue charts for the ui-organized design system: `LineChart`, `AreaChart`,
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
pnpm add @ui-organized/vue-charts @ui-organized/vue @ui-organized/tokens
```

`@ui-organized/vue` is a **peer**, as with the data table.

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/vue/styles.css";
import "@ui-organized/vue-charts/styles.css";
```

A `MapChart` takes its shapes as TopoJSON in `topology`.
`@ui-organized/charts-core/maps` has the world's countries and the US states;
with pnpm, add `@ui-organized/charts-core` to your dependencies to import it.

## Use

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LineChart } from "@ui-organized/vue-charts";

const hidden = ref<string[]>([]);
const data = [
  { month: "Jan", revenue: 12_400, refunds: 800 },
  { month: "Feb", revenue: 14_800, refunds: 950 },
];
</script>

<template>
  <LineChart
    label="Revenue by month"
    :data="data"
    index="month"
    :series="[
      { key: 'revenue', label: 'Revenue' },
      { key: 'refunds', label: 'Refunds' },
    ]"
    v-model:hidden-series="hidden"
  />
</template>
```

`hiddenSeries` and `view` are `v-model`s, with `defaultHiddenSeries` and
`defaultView` for an uncontrolled start. `description` and `empty` are also
slots. CHARTS.md in the repository explains how the charts are built.
