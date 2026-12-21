# @ui-organized/angular-charts

Angular charts for the ui-organized design system: line, area, bar, donut,
scatter, dot, composed, waterfall, funnel, candlestick, distribution, map,
radar, radial, gauge, histogram, Sankey, tree, network, heatmap, waffle, Gantt,
treemap, sunburst and marimekko charts and a sparkline, drawn by
[Unovis](https://unovis.dev) through
[`@ui-organized/charts-core`](../charts-core). The same inputs and markup as
[`@ui-organized/react-charts`](../react-charts).

## Install

```bash
pnpm add @ui-organized/angular-charts @ui-organized/angular @ui-organized/tokens
```

`@ui-organized/angular` is a **peer**, as with the data table. Add the charts'
stylesheet to `angular.json`'s `styles`, after the component styles:

```json
"styles": [
  "@ui-organized/tokens/variables.css",
  "@ui-organized/angular/styles.css",
  "@ui-organized/angular-charts/styles.css",
  "src/styles.css"
],
"allowedCommonJsDependencies": ["striptags"]
```

Unovis sanitises SVG strings with `striptags`, which is CommonJS. Without the
second line, `ng build` warns about it on every build.

Expect `ng build` to go over the Angular CLI's default `initial` budget (500 kB
warning, 1 MB error). A new app with one chart and the charts and blocks
stylesheets already fails it, and a test app with fourteen charts, a data table
and thirteen blocks came to about 2 MB. Raise the budget in `angular.json`
under `configurations › production › budgets` to what the Angular starter
uses:

```json
"budgets": [
  { "type": "initial", "maximumWarning": "2MB", "maximumError": "2.5MB" }
]
```

Or lazy-load the chart-heavy routes.

A `MapChart` takes its shapes as TopoJSON in `topology`.
`@ui-organized/charts-core/maps` has the world's countries and the US states;
with pnpm, add `@ui-organized/charts-core` to your dependencies to import it.

## Use

Each chart is a standalone component on the element it renders: a `<figure>` for
the four framed charts, a `<div>` for the sparkline.

```ts
import { Component, signal } from "@angular/core";
import { UioLineChart } from "@ui-organized/angular-charts";

@Component({
  selector: "app-revenue",
  imports: [UioLineChart],
  template: `
    <figure
      uioLineChart
      label="Revenue by month"
      [data]="data"
      index="month"
      [series]="series"
      [(hiddenSeries)]="hidden"
    ></figure>
  `,
})
export class Revenue {
  protected readonly hidden = signal<string[]>([]);
  protected readonly data = [
    { month: "Jan", revenue: 12_400, refunds: 800 },
    { month: "Feb", revenue: 14_800, refunds: 950 },
  ];
  protected readonly series = [
    { key: "revenue", label: "Revenue" },
    { key: "refunds", label: "Refunds" },
  ];
}
```

| Selector                       | Component              |
| ------------------------------ | ---------------------- |
| `figure[uioLineChart]`         | `UioLineChart`         |
| `figure[uioAreaChart]`         | `UioAreaChart`         |
| `figure[uioBarChart]`          | `UioBarChart`          |
| `figure[uioDonutChart]`        | `UioDonutChart`        |
| `figure[uioScatterChart]`      | `UioScatterChart`      |
| `figure[uioDotChart]`          | `UioDotChart`          |
| `figure[uioComposedChart]`     | `UioComposedChart`     |
| `figure[uioWaterfallChart]`    | `UioWaterfallChart`    |
| `figure[uioFunnelChart]`       | `UioFunnelChart`       |
| `figure[uioCandlestickChart]`  | `UioCandlestickChart`  |
| `figure[uioDistributionChart]` | `UioDistributionChart` |
| `figure[uioMapChart]`          | `UioMapChart`          |
| `figure[uioRadarChart]`        | `UioRadarChart`        |
| `figure[uioRadialChart]`       | `UioRadialChart`       |
| `figure[uioGaugeChart]`        | `UioGaugeChart`        |
| `figure[uioHistogramChart]`    | `UioHistogramChart`    |
| `figure[uioSankeyChart]`       | `UioSankeyChart`       |
| `figure[uioTreeChart]`         | `UioTreeChart`         |
| `figure[uioNetworkChart]`      | `UioNetworkChart`      |
| `figure[uioHeatmapChart]`      | `UioHeatmapChart`      |
| `figure[uioWaffleChart]`       | `UioWaffleChart`       |
| `figure[uioGanttChart]`        | `UioGanttChart`        |
| `figure[uioTreemapChart]`      | `UioTreemapChart`      |
| `figure[uioSunburstChart]`     | `UioSunburstChart`     |
| `figure[uioMarimekkoChart]`    | `UioMarimekkoChart`    |
| `div[uioSparkline]`            | `UioSparkline`         |

`hiddenSeries` and `view` are models, so `[(hiddenSeries)]` and `[(view)]` bind
both ways. Left unbound, each starts from `defaultHiddenSeries` or
`defaultView`. A funnel, a distribution chart or a map has one measure and
nothing to hide, so it takes `[(view)]` alone, and so does a Sankey chart,
whose flows each need both ends, and a tree chart, whose nodes are one series.
A network chart's series are its nodes' groups, so `[(hiddenSeries)]` hides a
group's nodes and their links. To replace the empty state, put your own
content inside the chart with `uioChartEmpty` (import `UioChartEmpty`).

The charts work zoneless. Nothing is drawn on the server: the plot box keeps its
height there and the chart draws after the first browser render. CHARTS.md in
the repository explains how the charts are built.

## Token contract

`token-contract.json` ships with this package, at
`@ui-organized/angular-charts/token-contract.json`: every CSS custom property the
charts read and don't define, generated from them, so it matches the version you
install. A theme must define everything under `tokens`, the `--color-chart-*`
colours among them. Without those the series draw black, or not at all, and the
first chart to mount warns. `optional` lists the scale steps
(`--color-chart-seq-*`, `--color-chart-div-*`) a theme may also define, each with
the colour a chart mixes in its place. The components' own tokens are in
`@ui-organized/angular/token-contract.json`.
