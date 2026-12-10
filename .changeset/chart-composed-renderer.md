---
"@ui-organized/charts-core": minor
---

New `composedRenderer` and `ComposedChartSpec`, for `mountChart(element, spec, composedRenderer)`: bars, lines and areas over one index, each series read against the left value axis or a second one on the right (`axis: "secondary"`), with the second axis' ticks on the first axis' gridlines. `ChartKind` gains `"composed"`. A page that doesn't use it ships none of it. No framework component uses it yet; ComposedChart follows.
