---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`SankeyChart` is new, in React, Svelte, Vue and Angular (`figure[uioSankeyChart]`). It shows how much flows from each thing to the next, such as visits from where they came from to the page they landed on, and on to an order.

- **Flows:** each row of `data` is a flow. `source` and `target` name its ends and `value` holds how much. The nodes are the names the rows give, each a bar as tall as what passes through it, with a band per flow as wide as its value.
- **Flows left out:** a row with no end, the same name at both ends, no value above 0, or a flow back to a node it came from (a loop) is left out of the plot and the table.
- **Order:** the layout comes out the same every time. `nodeOrder` lists names in the order each column keeps.
- **Colours:** each node takes the next palette slot in the order the rows first name it, and each flow its source's colour. Every node is named beside its bar, so the legend is left out unless `legend` asks for it.
- **Readouts:** a node's readout gives its totals in and out (`inLabel`, `outLabel`); a flow's gives "source → target" and its value. A click pins the readout, and the keyboard steps through the flows.
- **The table** lists each flow under `sourceLabel`, `targetLabel` and `valueLabel`.

charts-core exports `sankeyChartModel`, `sankeyRenderer`, and the `SankeyChartInput` and `SankeyChartSpec` types.
