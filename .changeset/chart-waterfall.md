---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`WaterfallChart` is new, in React, Svelte, Vue and Angular (`figure[uioWaterfallChart]`). It shows how a starting value becomes a final one, a step at a time: revenue down to operating profit, or a month's cash from its opening balance to its closing one.

- **Steps:** each row of `data` is a step, and `value` holds its change. A change is a bar from where the running total stood to where it leaves it, and a thin line joins each bar's end to the next.
- **Totals:** a row where the `total` field is true draws a bar from 0 to the running total, for a subtotal or the result. A total with a value of its own sets the running total to it, as an opening balance does.
- **Colours by kind:** increases take palette slot 1, decreases slot 2 and totals the Other grey. The legend keys the kinds the data has and hides any of them. `increaseLabel`, `decreaseLabel` and `totalLabel` rename them.
- **Value labels** (`valueLabels`, on by default) sit past each bar's end: a change with its sign, a total as it is. A label that would overlap another is left out.
- **The XY charts' props:** `yDomain`, `grid`, `references`, `indexFormat` and the formats work as they do on a bar chart, and `orientation="horizontal"` lists the steps down the plot.
- **Readouts:** the pointer reads the step at it, anywhere along its column, with the change and the running total after it. A click pins the readout, and the keyboard steps through the steps.
- **The table** lists every step's change and the running total after it.

charts-core exports `waterfallChartModel`, `waterfallRenderer`, and the `WaterfallChartInput`, `WaterfallChartSpec` and `ChartWaterfallKind` types.
