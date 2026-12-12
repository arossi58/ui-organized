---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`MapChart` is new, in React, Svelte, Vue and Angular (`figure[uioMapChart]`). It shows values across places: filled areas, bubbles, routes or arrows on a map.

- **Shapes:** `topology` takes any TopoJSON and is required. The new `@ui-organized/charts-core/maps` entry has `worldCountries` (world-atlas, Natural Earth) and `usStates` (us-atlas, US Census Bureau), both ISC with public-domain data; a bundle carries only the shapes it imports. `object` picks which of the topology's objects to draw.
- **Variants:** a `choropleth` (the default) fills each area by its value; its rows name their areas by the shape's `id`, or by a property with `match: "name"`. `variant="bubble"` sizes a circle at each place's `lon` and `lat` by area; `"routes"` draws a great-circle arc between two of `places`, wider for more; `"vectors"` points an arrow at each place along `direction`, longer for more.
- **Colour:** a choropleth runs on the sequential scale, or on the diverging scale about 0 when its values are both sides of it, and is keyed by a graded scale legend; `legend={false}` hides it. An area with no data stays grey.
- **Projections:** `equalEarth` (the default), `mercator`, `albersUsa` and `globe`, with `center` to centre on a longitude and latitude and `graticule` to hide the lines of latitude and longitude.
- **A globe turns:** drag it, press Shift and an arrow key to turn it 15°, or click a spot to face it. Stepping with the arrow keys turns it to face each value, so none is hidden on its far side.
- **Readouts:** the pointer reads the area under it, or the nearest bubble, arrow or route; a click pins the readout, and the keyboard steps through the rows in the table's order.
- **The table** lists each area and its value; each place with its longitude, latitude (and direction) and value; or each route's two ends and its value.

charts-core exports `mapChartModel` and the `MapChartInput` and `ChartMapVariant` types, and `mapRenderer` draws every variant.
