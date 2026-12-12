---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`MarimekkoChart` is new, in React, Svelte, Vue and Angular (`figure[uioMarimekkoChart]`). It is a 100% stacked bar whose columns vary in width, showing a whole split two ways at once, such as revenue by channel and by product line within each.

- **A stacked bar chart's props:** each row of `data` is a column, named by `index`, as wide as its share of the whole, and each of `series` is a cell in it, as tall as its share of the column. A missing or negative value counts as 0.
- **Shares in the readout and the table:** each cell's value, its share of its column and its share of the total (`columnShareLabel`, `totalShareLabel`). The table names its columns with `indexLabel`, `seriesLabel` and `valueLabel`.
- **Labels** (`labels`, on by default) write each cell's share of its column inside it, only where it fits whole. `grid` draws gridlines across the share axis.
- **The legend** hides a series, and the columns are laid out again from the rest.

charts-core exports `marimekkoChartModel`, `marimekkoRenderer`, and the `MarimekkoChartInput` and `MarimekkoChartSpec` types.
