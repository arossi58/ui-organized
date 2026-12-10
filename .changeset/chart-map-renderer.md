---
"@ui-organized/charts-core": minor
---

New `mapRenderer` and `MapChartSpec`, for `mountChart(element, spec, mapRenderer)`: a choropleth over TopoJSON shapes (`topology`), each area filled by its value from the sequential scale, in the `equalEarth`, `mercator`, `albersUsa` or `orthographic` projection (`ChartMapProjection`), with `rotate` to turn a globe. `ChartTopology` types the shapes it takes, and `ChartKind` gains `"map"`. charts-core now depends on `d3-geo` and `topojson-client`. A page that doesn't use maps ships none of it. No framework component uses it yet; MapChart follows.
