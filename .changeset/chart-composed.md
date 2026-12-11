---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`ComposedChart` is new, in React, Svelte, Vue and Angular (`figure[uioComposedChart]`). It draws bars, lines and areas over one index, for measures read together, such as sessions with the share of them that converted.

- **`series`:** each series says how it is drawn (`type`: `bar`, `line` or `area`). With `axis: "secondary"` it is read against a second value axis on the right, whose ticks fall on the left axis' gridlines.
- **Zeros:** an axis with a bar or an area on it starts from zero, and when both axes do, their zeros share a gridline. Bars below zero on the right axis widen the left one below zero so that they still meet.
- **`secondaryValueFormat`** writes the right axis' labels, and its series in the readout and the table. **`secondaryAxisLabel`** changes how the legend names a series on the right: "Conversion rate (right axis)" by default.
- **The XY charts' props:** `data`, `index`, `yDomain`, `grid`, `references`, `curve` and the formats work as they do on a bar or line chart. A reference's label sits between the plot and the right axis.
- **Readouts:** the pointer and the keyboard read every series at an index value, each in its own units. A click pins the readout.
- **The legend:** a bar's key is a square and a line's or an area's is a line, and their labels share one baseline.

charts-core exports `composedChartModel` and the `ComposedChartInput` type. `composedRenderer` now draws references and the zero line, and takes `yDomain`.
