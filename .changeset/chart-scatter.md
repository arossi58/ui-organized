---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`ScatterChart` is new, in React, Svelte, Vue and Angular (`figure[uioScatterChart]`). It draws a point for each row, placed by two fields.

- **`x` and `y`:** place each point. `x` can hold numbers, dates or categories. Each axis is titled with its field's name (`xLabel`, `yLabel`) and rounded out to a tick. Either axis draws a zero line where it crosses 0, and `xDomain` and `yDomain` fix an axis's ends.
- **`size`:** makes it a bubble chart. A bubble's area is in proportion to its value, up to 32px across. The largest bubbles are drawn first, so a small one is never hidden.
- **`group`:** colours each point by its group. Each group gets a legend entry that hides it, and pointing at an entry sets back the other groups.
- **`index`:** names each point. The name heads the point's readout and its row in the table.
- **Readouts:** the pointer reads the point nearest it, within 16px, and sets back the rest. A click pins the readout. The keyboard steps through the points in the table's order.
- **The table:** a row per point, with a column for each field. Each value is written as the readout writes it.

charts-core exports `scatterRenderer` and `scatterChartModel`.
