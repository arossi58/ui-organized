---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`HistogramChart` is new, in React, Svelte, Vue and Angular (`figure[uioHistogramChart]`). It shows how one measure's values are spread, such as what each order came to.

- **Values:** each row of `data` is one value, read from its `value` field. An optional `group` field splits them into a few groups, coloured in the order they first appear and named in a legend that hides them.
- **Three variants:** `variant="histogram"` (the default) counts the values in each bin as touching bars, with groups stacked. `"density"` draws each group's smoothed curve, overlapping, with a light fill under a 2px line. `"ecdf"` draws each group's share at or below each value as steps rising to 100%.
- **Bins** come from the data by default. `bins` asks for about a number of them, or sets their width with `{ width }`. Every group shares the same bins, and hiding a group moves none of them. `bandwidth` sets the density's smoothing.
- **Labels:** `valueLabel` names the value axis. `measureLabel` names the other one, which defaults to Count, Density or Share at or below.
- **Readouts:** the pointer reads the bin under it, or over a curve the nearest bin, marked on each curve. A click pins the readout, and the keyboard steps through the bins.
- **The table** lists every bin: its span and counts, the density at its middle, or the share at or below its upper edge.

charts-core exports `histogramChartModel`, `histogramRenderer`, and the `HistogramChartInput`, `HistogramChartSpec`, `ChartHistogramVariant` and `ChartHistogramBins` types.
