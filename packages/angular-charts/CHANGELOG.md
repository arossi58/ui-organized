# @ui-organized/angular-charts

## 6.3.0

### Minor Changes

- 1b1e6e9: The charts in Angular: `figure[uioLineChart]`, `figure[uioAreaChart]`, `figure[uioBarChart]`, `figure[uioDonutChart]` and `div[uioSparkline]`, standalone and zoneless-ready, with the same inputs and markup as React's, drawn by the same Unovis mount in `@ui-organized/charts-core`.
  - `[(hiddenSeries)]` and `[(view)]` are models; left unbound, each starts from its `default…` input.
  - Put your own empty state inside the chart with `uioChartEmpty`.
  - Add `@ui-organized/angular-charts/styles.css` to `angular.json`'s `styles` after `@ui-organized/angular/styles.css`.
  - The adapter imports Unovis through charts-core's deep entry points, not `@unovis/angular`, so `ng build` emits no map, graph or 3D chunks.

### Patch Changes

- Updated dependencies [822aecb]
  - @ui-organized/charts-core@6.3.0
