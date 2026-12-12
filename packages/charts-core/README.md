# @ui-organized/charts-core

The framework-free half of the ui-organized charts. The React adapter is
[`@ui-organized/react-charts`](../react-charts); Svelte, Vue and Angular follow.
Unless you are writing an adapter, install one of those, not this.

What it holds:

- **`mountChart(element, spec)`**: the one [Unovis](https://unovis.dev) mount
  every adapter shares. It returns `{ update(spec), destroy() }`, and reaches
  Unovis through deep entry points only, so no map or graph code reaches a
  consumer's bundle. Each kind has a renderer (`xyRenderer`, `donutRenderer`,
  `sparklineRenderer`, `scatterRenderer`, `dotRenderer`, `composedRenderer`, `waterfallRenderer`, `funnelRenderer`, `treemapRenderer`, `sunburstRenderer`, `marimekkoRenderer`, or your own `ChartRenderer`), passed as a third argument
  so that a bundle carries only the kinds its charts use. Without one,
  `mountChart` picks among line, area, bar, donut and sparkline itself.
- **The chart models** (`xyChartModel`, `donutChartModel`, `sparklineModel`,
  `scatterChartModel`, `dotChartModel`, `composedChartModel`, `waterfallChartModel`, `funnelChartModel`, `treemapChartModel`, `sunburstChartModel`, `marimekkoChartModel`):
  from a component's props and its hidden series, everything the frame shows,
  which is the spec, the table, the legend and the empty state. Every adapter
  renders from them.
- **What the models are built from**: series colour slots (`resolveSeries`,
  `toggleHidden`, `donutCategories`), the table view (`chartTable`,
  `donutTable`), the legend (`legendItems`, `showLegend`), the hover readout
  (`readoutElement`) and the sparkline's accessible name (`describeTrend`).
- **`hierarchyOf(data, { index, parent, value })`**: flat rows, each naming
  its parent, as a hierarchy, for the treemap and the sunburst. A parent
  without a value is the sum of its children. Rows with no name, a repeated
  name, a parent no row has or a cycle are left out and listed in `problems`;
  it never throws.
- **The stylesheet**, as `@ui-organized/charts-core/styles`, with Unovis themed
  from the design tokens.
- **`@ui-organized/charts-core/testing`**: `installChartTestDom()`, the
  polyfills a chart needs to draw in jsdom.

CHARTS.md in the repository explains the design.
