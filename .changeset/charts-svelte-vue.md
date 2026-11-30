---
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
---

The charts in Svelte and Vue: `LineChart`, `AreaChart`, `BarChart`, `DonutChart` and `Sparkline`, with the same props and markup as React's, drawn by the same Unovis mount in `@ui-organized/charts-core`.

- **Svelte:** `bind:hiddenSeries` and `bind:view`, with `onHiddenSeriesChange` and `onViewChange`; `description` and `empty` take a string or a snippet. Import `@ui-organized/svelte-charts/styles.css` after the component styles.
- **Vue:** `v-model:hidden-series` and `v-model:view`; `description` and `empty` are also slots. Import `@ui-organized/vue-charts/styles.css` after the component styles.
