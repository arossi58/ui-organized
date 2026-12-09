# @ui-organized/svelte-charts

## 6.3.0

### Minor Changes

- 3fc49b8: The charts in Svelte and Vue: `LineChart`, `AreaChart`, `BarChart`, `DonutChart` and `Sparkline`, with the same props and markup as React's, drawn by the same Unovis mount in `@ui-organized/charts-core`.
  - **Svelte:** `bind:hiddenSeries` and `bind:view`, with `onHiddenSeriesChange` and `onViewChange`; `description` and `empty` take a string or a snippet. Import `@ui-organized/svelte-charts/styles.css` after the component styles.
  - **Vue:** `v-model:hidden-series` and `v-model:view`; `description` and `empty` are also slots. Import `@ui-organized/vue-charts/styles.css` after the component styles.

### Patch Changes

- 0bf3ff8: The Svelte packages no longer ship their test files.

  Their tests sit beside the source, and the build copied them into the package: 16 test modules and three test fixtures in `@ui-organized/svelte`, with their declarations and source maps, plus a few in the table and charts packages. They are now left out of the published files.

- Updated dependencies [822aecb]
  - @ui-organized/charts-core@6.3.0
