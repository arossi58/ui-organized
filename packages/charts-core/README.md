# @ui-organized/charts-core

The framework-free half of the ui-organized charts. The React adapter is
[`@ui-organized/react-charts`](../react-charts); Svelte, Vue and Angular follow.
Unless you are writing an adapter, install one of those, not this.

What it holds:

- **`mountChart(element, spec)`**: the one [Unovis](https://unovis.dev) mount
  every adapter shares. It returns `{ update(spec), destroy() }`, and reaches
  Unovis through deep entry points only, so no map or graph code reaches a
  consumer's bundle. Each kind has a renderer (`xyRenderer`, `donutRenderer`,
  `sparklineRenderer`, `scatterRenderer`, `dotRenderer`, `composedRenderer`,
  `waterfallRenderer`, `funnelRenderer`, `candlestickRenderer`,
  `distributionRenderer`, `mapRenderer`, `radarRenderer`, `radialRenderer`,
  `gaugeRenderer`, `histogramRenderer`, `sankeyRenderer`, `treeRenderer`,
  `networkRenderer`, `heatmapRenderer`, `waffleRenderer`, `ganttRenderer`,
  `treemapRenderer`, `sunburstRenderer`, `marimekkoRenderer`, or your own
  `ChartRenderer`), passed as a third argument so that a bundle carries only the
  kinds its charts use. Without one, `mountChart` picks among line, area, bar,
  donut and sparkline itself.
- **The chart models** (`xyChartModel`, `donutChartModel`, `sparklineModel`,
  `scatterChartModel`, `dotChartModel`, `composedChartModel`,
  `waterfallChartModel`, `funnelChartModel`, `candlestickChartModel`,
  `distributionChartModel`, `mapChartModel`, `radarChartModel`,
  `radialChartModel`, `gaugeChartModel`, `histogramChartModel`,
  `sankeyChartModel`, `treeChartModel`, `networkChartModel`,
  `heatmapChartModel`, `waffleChartModel`, `ganttChartModel`,
  `treemapChartModel`, `sunburstChartModel`, `marimekkoChartModel`): from a
  component's props and its hidden series, everything the frame shows, which is
  the spec, the table, the legend and the empty state. Every adapter renders
  from them.
- **What the models are built from**: series colour slots (`resolveSeries`,
  `toggleHidden`, `donutCategories`), the table view (`chartTable`,
  `donutTable`, `flowTable`), the legend (`legendItems`, `showLegend`), the hover readout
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
- **`@ui-organized/charts-core/maps`**: shapes for `MapChart`'s required
  `topology`, as TopoJSON. `worldCountries` is every country at 1:110 million
  (objects `countries`, by ISO 3166 numeric `id` and `properties.name`, and
  `land`); `usStates` is every US state at 1:10 million (objects `states`, by
  FIPS `id` and `properties.name`, and `nation`). Each is its own export, and
  nothing else imports the entry, so a bundle carries only the shapes it draws.
  Any other TopoJSON works as well. With pnpm, add `@ui-organized/charts-core`
  to your own dependencies to import it from an app.

## Map data

`@ui-organized/charts-core/maps` bundles
[world-atlas](https://github.com/topojson/world-atlas) 2.0.2, made from
[Natural Earth](https://www.naturalearthdata.com/) data, and
[us-atlas](https://github.com/topojson/us-atlas) 3.0.1, made from the US Census
Bureau's cartographic boundary files. Both sources are in the public domain,
and both packages are under this licence:

> Copyright 2013-2019 Michael Bostock
>
> Permission to use, copy, modify, and/or distribute this software for any
> purpose with or without fee is hereby granted, provided that the above
> copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
> REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
> AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
> INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
> LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
> OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
> PERFORMANCE OF THIS SOFTWARE.

Natural Earth's boundaries are its own view of disputed areas, not the design
system's.

CHARTS.md in the repository explains the design.
