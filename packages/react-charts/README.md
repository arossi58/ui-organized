# @ui-organized/react-charts

React charts for the ui-organized design system: `LineChart`, `AreaChart`,
`BarChart`, `DonutChart`, `ScatterChart`, `DotChart`, `ComposedChart`,
`WaterfallChart`, `FunnelChart`, `CandlestickChart`, `DistributionChart`,
`MapChart`, `RadarChart`, `RadialChart`, `GaugeChart`, `HistogramChart`,
`SankeyChart`, `TreeChart`, `NetworkChart`, `HeatmapChart`, `WaffleChart`,
`GanttChart`, `TreemapChart`, `SunburstChart`, `MarimekkoChart` and `Sparkline`,
drawn by [Unovis](https://unovis.dev) through
[`@ui-organized/charts-core`](../charts-core).

Every chart is a named `<figure>` with a real `<table>` of its data, a legend of
toggle buttons, and colours from the design system's chart tokens.

## Install

```bash
pnpm add @ui-organized/react-charts @ui-organized/react @ui-organized/tokens
```

`@ui-organized/react` is a **peer**, not a dependency, as with the data table.

```ts
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
import "@ui-organized/react-charts/styles";
```

A `MapChart` takes its shapes as TopoJSON in `topology`.
`@ui-organized/charts-core/maps` has the world's countries and the US states;
with pnpm, add `@ui-organized/charts-core` to your dependencies to import it.

## Use

```tsx
import { Stat } from "@ui-organized/react";
import { BarChart, LineChart, Sparkline } from "@ui-organized/react-charts";

const data = [
  { month: "Jan", revenue: 12_400, refunds: 800 },
  { month: "Feb", revenue: 14_800, refunds: 950 },
  { month: "Mar", revenue: 13_100, refunds: 600 },
];

<LineChart
  label="Revenue by month"
  description="2026, in US dollars"
  data={data}
  index="month"
  series={[
    { key: "revenue", label: "Revenue" },
    { key: "refunds", label: "Refunds" },
  ]}
  valueFormat={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
/>;

<BarChart
  label="Revenue by month"
  data={data}
  index="month"
  series={[{ key: "revenue", label: "Revenue" }]}
/>;

<Stat
  label="Revenue"
  value="$13,100"
  chart={<Sparkline label="Revenue, last 3 months" data={data} value="revenue" />}
/>;
```

- `series` is an array, in colour and legend order. Series take
  `--color-chart-1` to `--color-chart-8` in that order and keep them when others
  are hidden.
- `label` is required: it names the figure and its table, and the drawing itself
  is hidden from screen readers.
- The plot is drawn after mount. The server renders the frame and the table,
  with the plot box at its final height.

The docs site has a page per chart. CHARTS.md in the repository explains how
they are built.
