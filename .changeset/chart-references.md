---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Line, area and bar charts take `references`: lines and bands to read the data against, such as a target, a normal range or a launch. A reference sits on the value axis, or at index values with `axis: "index"`. Each is drawn on the plot with its label, which goes in a gutter beside the plot or a row above it, never on the data. Each is also listed under the table, as a row of a new `<tfoot>`. The value axis stretches to reach every value-axis reference.

A chart whose values cross 0 now draws a solid zero line. A legend entry under the pointer, or under keyboard focus, sets the other series back, so one series can be followed among several. The value axis' gridlines now fall on its labelled ticks: before, every other gridline had no label.

charts-core exports the `ChartReference` types, `placeReferences`, `referenceFootnotes` and `ChartFootnote`. `ChartTableModel` gains `footnotes`, and a renderer can implement `highlight(key)` to support the legend.
