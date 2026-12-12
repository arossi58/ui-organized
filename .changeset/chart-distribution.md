---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`DistributionChart` is new, in React, Svelte, Vue and Angular (`figure[uioDistributionChart]`). It shows how the values of one measure spread within each group, such as reply times by day, as box plots, violins, ridgelines or a beeswarm.

- **Groups:** each row of `data` is one value. `index` names its group and `value` holds the number. Groups come in the order they first appear.
- **`variant`:**
  - `box` (the default) draws a box from the first quartile to the third, the median across it, whiskers to the furthest value within 1.5 × IQR, and a dot for each value past them.
  - `violin` draws each group's mirrored density, with its quartiles and median inside.
  - `ridgeline` gives each group a row of its own, its ridge rising into the row above, and grows the plot with the groups.
  - `beeswarm` draws a dot per value, moved aside only as far as it must be to clear the others.
- **One colour:** every group takes palette slot 1, and the legend is left out unless `legend` asks for it.
- **Readouts:** the pointer reads the group under it, with its count, least value, quartiles, median, most and how many outliers it has. On a beeswarm it reads the dot nearest it. A click pins the readout, and the keyboard steps through the groups.
- **The table** lists each group's count, min, Q1, median, Q3, max and outliers. `summaryLabels` renames those columns, in the table and the readout.

charts-core exports `distributionChartModel`, `distributionRenderer`, and the `DistributionChartInput`, `DistributionChartSpec`, `DistributionLabels` and `ChartDistributionVariant` types.
