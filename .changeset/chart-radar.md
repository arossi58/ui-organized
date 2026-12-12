---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`RadarChart` is new, in React, Svelte, Vue and Angular (`figure[uioRadarChart]`). It compares a few items scored on the same measures, such as releases rated on speed, support and price.

- **Spokes and polygons:** each row of `data` is a measure, a spoke clockwise from the top, and each of `series` is a polygon through its values: a 2px line over a light wash, in its palette slot.
- **Rings** fall on the values a value axis would tick, from 0 at the centre, and are labelled beside the top spoke. `max` fixes the outer ring, such as 5 for a score out of 5.
- **Readouts:** the pointer reads the spoke nearest it, with every series' value, and shows that spoke's points. A click pins the readout, and the keyboard steps through the spokes.
- **The legend** hides a series and, under the pointer, sets back the others.
- **The table** lists a row per spoke and a column per series.

charts-core exports `radarChartModel`, `radarRenderer`, and the `RadarChartInput` and `RadarChartSpec` types.
