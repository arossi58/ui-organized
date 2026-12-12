---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`HeatmapChart` is new, in React, Svelte, Vue and Angular (`figure[uioHeatmapChart]`). It shows a value for each pair of two categories as a grid of shaded cells, such as sessions by weekday and hour, or change by region and month.

- **Cells:** each row of `data` is one cell, naming its column (`x`), its row (`y`) and its `value`. Columns and rows take the order their names first appear in. A missing cell is drawn as an empty outline, never as a low value, and reads "–" in the readout and the table.
- **Colour:** the sequential scale's 7 steps from the least value to the most. `colorScale="diverging"` takes the diverging scale's 9 steps instead, either side of 0, for signed values.
- **A scale legend** keys the shades: the value's name, the steps, and the lowest and highest values (and a diverging scale's middle) as text. `legend={false}` leaves it out. Every chart frame can now show one, from a model's new `scale`.
- **Value labels** (`valueLabels`, off by default) write each value in its cell where it fits, in the inverse text colour on the strongest steps.
- **Readouts:** the pointer reads the cell under it, with its row, column and value (`valueLabel` names it). A click pins the readout, and the keyboard steps through every cell, row by row.
- **The table** is the matrix: a row per row and a column per column, its first column headed `yLabel`.

charts-core exports `heatmapChartModel`, `heatmapRenderer`, the `HeatmapChartInput` and `HeatmapChartSpec` types, and for any chart that colours by value, `scaleLegend`, `scaleDomain`, `scaleStep`, `scaleColorVar`, `chartScaleClass` and the `ChartScaleLegend` and `ChartScaleKind` types. The adapters export `ChartScaleKind` too.
