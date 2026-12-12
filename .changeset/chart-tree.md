---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`TreeChart` is new, in React, Svelte, Vue and Angular (`figure[uioTreeChart]`). It shows how things nest, such as teams under the team they report to, or pages under their sections.

- **Nodes:** each row of `data` is a node. `index` names it and `parent` (default `"parent"`) names its parent's row. A row with no parent is a root; more than one makes a forest. `value`, when given, is a number for the readout and the table, and a parent without one takes its children's sum.
- **Rows left out:** a row with no name, a name already taken, a parent no row names, or a parent that loops back to it is left out of the plot and the table, with the rows under it.
- **Orientation:** `horizontal` (the default) runs the levels left to right, each node a dot with its name beside it. `vertical` is an org chart, each node a box with its name inside.
- **Names:** every name is measured. When the longest don't fit, every name is cut to one width with an ellipsis, and left out when there is room for only a few characters. The readout and the table give every name in full.
- **Colour:** every node is the first palette slot and the links are thin and grey, so the legend is left out unless `legend` asks for it.
- **Readouts:** a node's readout gives its parent (`parentLabel`), its level (`levelLabel`) and its value (`valueLabel`), and picks out the path down to it. A click pins the readout, and the keyboard steps through the nodes, each before its children.
- **The table** lists the nodes in the same order, with their parent, level and value.

charts-core exports `treeChartModel`, `treeRenderer`, and the `TreeChartInput`, `TreeChartSpec` and `TreeOrientation` types. It now depends on `d3-hierarchy`.
