---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`ScatterChart` takes `variant="hexbin"`, in React, Svelte, Vue and Angular. It counts the points into hexagons, each coloured by how many points it holds, for more points than can be read one by one.

- **Hexagons** tile the plot in the axes' units, so the table lists the same ones at any width. `hexbinColumns` sets about how many fit across (20 by default). A hexbin needs a number `x`, and leaves out `size` and `group`.
- **Colour** is the count, on the seven steps of the sequential scale, with the scale legend where the groups' legend goes. `countLabel` names what is counted ("Count" by default).
- **Readouts:** the pointer reads the hexagon under it and rings it. The readout gives the hexagon's extent across and up and its count. A click pins it, and the keyboard steps through the hexagons, row by row from the top.
- **The table** lists every hexagon with points in it: its extent across, its extent up and its count.
- **charts-core:** a point near a hexagon's corner is now always counted in the hexagon whose centre is nearest.

charts-core exports the `ChartScatterVariant` type.
