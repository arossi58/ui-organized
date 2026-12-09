---
"@ui-organized/charts-core": minor
---

New chart models: `xyChartModel`, `donutChartModel` and `sparklineModel` turn a chart's props and its hidden series into the spec, the table, the legend entries and the empty state (`ChartModel`). React, Svelte, Vue and Angular now all render their charts from these. Nothing a chart draws or takes changes. `mountChart` also skips an update whose spec holds the same values as the one already drawn, instead of replaying the transition.
