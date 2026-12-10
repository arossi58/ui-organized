---
"@ui-organized/charts-core": minor
---

New `radarRenderer` and `RadarChartSpec`, for `mountChart(element, spec, radarRenderer)`: a radar drawn as charts-core's own Unovis component, with hover and keyboard readouts and the legend's isolate. `ChartKind` gains `"radar"`. A page that doesn't use it ships none of it. No framework component uses it yet; RadarChart follows.
