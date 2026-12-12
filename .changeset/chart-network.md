---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`NetworkChart` is new, in React, Svelte, Vue and Angular (`figure[uioNetworkChart]`). It shows who or what is linked to what, such as people by the reviews they share, or products bought together.

- **Nodes and links:** each row of `data` is a node, named by `index`, with an optional `group`. Each row of `links` joins two nodes by name, `source` to `target`, with an optional `value` for how strong the link is.
- **Rows left out:** a node with no name or a name already taken, and a link with an end no node has, the same node at both ends, or two nodes already linked, are left out of the plot and the table.
- **Layout:** d3-force, run to the end at once from a seeded start, so the same rows lay out the same way every time and in every browser. It never animates.
- **Colour:** nodes take their group's palette slot, and links are thin and grey, a little wider for a bigger `value`.
- **Names:** the best-linked nodes are named first, beside their dots, and a name with no room is left out. The readout and the table give every name.
- **Groups are series:** the legend hides a group's nodes and their links, and nothing else moves. `hiddenSeries`, `defaultHiddenSeries` and their change events work as on the other series charts.
- **Readouts:** a node's readout gives its group (`groupLabel`) and how many links it has (`linksLabel`), and picks out its neighbours. A click pins the readout, and the keyboard steps through the nodes in the table's order.
- **The table** lists each node with its group, its link count and the nodes it links to (`linkedToLabel`), with each link's value when there is one.

charts-core exports `networkChartModel`, `networkRenderer`, and the `NetworkChartInput` and `NetworkChartSpec` types. It now depends on `d3-force`.
