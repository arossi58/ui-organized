---
"@ui-organized/charts-core": minor
---

Each kind of chart is now drawn by its own renderer, so a bundle carries only the kinds its charts use. `mountChart(element, spec)` draws line, area, bar, donut and sparkline exactly as before. A new kind passes its renderer as a third argument, `mountChart(element, spec, renderer)`, using the new `ChartRenderer` and `ChartInstance` types; `xyRenderer`, `donutRenderer` and `sparklineRenderer` are the built-in five. Bundle sizes are unchanged.
