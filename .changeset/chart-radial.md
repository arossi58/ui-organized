---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`RadialChart` is new, in React, Svelte, Vue and Angular (`figure[uioRadialChart]`). It puts values round a clock face, for a cycle such as the hours of a day or the months of a year.

- **Spokes:** each row of `data` is a spoke, clockwise from the top, so the last row sits beside the first. Names sit beyond the rim, thinned where they would crowd.
- **`variant`:** `bar` (the default) puts each row's series side by side in its wedge, growing out from a small hole; `line` closes a 2px line per series round the dial; `area` adds a light wash under it.
- **Rings** fall on the values a value axis would tick, labelled beside the top spoke. `max` fixes the rim.
- **Readouts:** the pointer reads the row whose wedge it is in, with every series' value, and the others step back. A click pins the readout, and the keyboard steps through the rows.
- **The legend** hides a series and, under the pointer, sets back the others.
- **The table** lists a row per spoke and a column per series.

charts-core exports `radialChartModel`, `radialRenderer`, and the `RadialChartInput`, `RadialChartSpec` and `ChartRadialVariant` types. React, Svelte and Vue export `ChartRadialVariant` too.
