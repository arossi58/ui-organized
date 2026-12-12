---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`SunburstChart` is new, in React, Svelte, Vue and Angular (`figure[uioSunburstChart]`). It shows parts of a whole, and the parts of those, as rings of arcs whose sweeps are their values, the top level innermost, such as revenue by region, country and city.

- **The treemap's rows and props:** each row of `data` is a node, named by `index` and naming its parent in `parent`, and `value` sizes each leaf. The colours, legend, readout, keyboard and table are the treemap's.
- **One ring per level** round a hole, each arc's children inside its sweep in the next ring out. A parent worth more than its children leaves the rest of its sweep empty.
- **Labels** (`labels`, on by default) write each arc's name inside it, along its ring or across it, turned to read left to right, only where it fits whole.

charts-core exports `sunburstChartModel`, `sunburstRenderer`, and the `SunburstChartInput` and `SunburstChartSpec` types.
