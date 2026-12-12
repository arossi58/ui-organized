---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`GaugeChart` is new, in React, Svelte, Vue and Angular (`figure[uioGaugeChart]`). It reads a value against its maximum, as a ring filling its track.

- **`shape`:** `arc` (the default) sweeps three quarters of a turn, open at the foot, for one value on a dial with the value and its name in the middle (`centerValue` and `centerLabel` replace them). `ring` sweeps a whole turn, for up to four concentric rings, each filling toward its own goal.
- **Rows are rings**, the first outermost: `value` names each ring's value, and `max` its maximum, as a number for every ring or the field holding each ring's own (100 by default). Ring widths follow the plot's size, with round ends.
- **Readouts:** the pointer reads the ring under it, or its bare track, with its value, maximum and share, and the others step back. A click pins the readout, and the keyboard steps through the rings.
- **The legend** shows for two rings or more; it hides a ring and, under the pointer, sets back the others.
- **The table** lists a row per ring, with its value, maximum and share (`valueLabel`, `maxLabel`, `shareLabel`).

charts-core exports `gaugeChartModel`, `gaugeRenderer`, and the `GaugeChartInput`, `GaugeChartSpec` and `ChartGaugeShape` types. React, Svelte and Vue export `ChartGaugeShape` too.
