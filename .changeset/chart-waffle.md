---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`WaffleChart` is new, in React, Svelte, Vue and Angular (`figure[uioWaffleChart]`). It shows parts of one whole as a 10 × 10 grid of squares, each a hundredth of it, so a share reads as a count.

- **Parts:** each row of `data` is a part, named by `index` and sized by `value`, as a donut's slices are. The squares fill row by row from the top left, part by part in the data's order, in palette slots, and past eight parts the smallest fold into Other (`otherLabel`).
- **Whole squares:** shares are rounded by the largest remainder, so the squares always number exactly 100.
- **One share of a total:** `total` makes the grid a fixed whole, such as 73 of 100 members renewed. The squares past the parts are left unfilled.
- **The legend** keys each part and hides it; without `total`, the shown parts then share the grid.
- **Readouts:** the pointer reads the part under it, with its exact share and value, and the other parts step back. A click pins the readout, and the keyboard steps through the parts.
- **The table** lists each part's value and its exact share (`indexLabel`, `valueLabel`, `shareLabel`).

charts-core exports `waffleChartModel`, `waffleRenderer`, and the `WaffleChartInput` and `WaffleChartSpec` types.
