---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`DotChart` is new, in React, Svelte, Vue and Angular (`figure[uioDotChart]`). It compares values across categories with a dot for each, in a row per category.

- **`variant`:** `dot` (the default) draws the dots alone, and its axis starts where the values do. `lollipop` puts each dot on a stem from 0, with two or more series side by side in a row. `dumbbell` joins each row's dots with a bar from its least value to its most, for a before and after.
- **`orientation`:** `horizontal` (the default) lists the rows down the plot in the data's order, so long category names read on one line. `vertical` puts them across.
- **The XY charts' props:** `data`, `index`, `series`, `yDomain`, `grid`, `references` and the formats work as they do on a bar chart. A value outside a fixed `yDomain` is not drawn.
- **Readouts:** pointing anywhere along a row reads all of its values and sets back the other rows. A click pins the readout, and the keyboard steps through the rows in the table's order.
- **The legend:** an entry hides its series, and pointing at it sets back the other series' dots and stems.

charts-core exports `dotRenderer`, `dotChartModel` and the `ChartDotVariant` type.
