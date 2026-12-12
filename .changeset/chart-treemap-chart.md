---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`TreemapChart` is new, in React, Svelte, Vue and Angular (`figure[uioTreemapChart]`). It shows parts of a whole, and the parts of those, as tiles whose areas are their values, such as spend by department and team.

- **Flat rows:** each row of `data` is a node, named by `index` (unique across the hierarchy), naming its parent in `parent` (default `"parent"`). A row with no parent is a top-level branch, and a single one with children is the whole. `value` sizes each leaf; a parent without one is the sum of its children.
- **Colour follows the branch:** every tile takes its top-level branch's colour, with 2px of surface between tiles. The legend lists the branches and hides one, as a donut's hides a slice.
- **Labels** (`labels`, on by default) write each tile's name and value inside it, only where they fit whole. `nested` adds a strip above each parent's tiles with its name, for deeper hierarchies.
- **Readouts:** the pointer reads a tile's path, its value, its share of its parent and its share of the whole. A click pins the readout, and the keyboard steps through every node, a parent picking out all its tiles.
- **The table** lists every node with its parent, value, share of parent and share of total. `parentLabel`, `parentShareLabel` and `totalShareLabel` rename those columns.

charts-core exports `treemapChartModel`, `treemapRenderer`, and the `TreemapChartInput` and `TreemapChartSpec` types, and `hierarchyOf`, which turns flat rows into a hierarchy and reports the rows it leaves out. charts-core now depends on `d3-hierarchy`, at the version Unovis already uses.
