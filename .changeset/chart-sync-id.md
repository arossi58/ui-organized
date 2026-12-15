---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Linked cursors: `LineChart`, `AreaChart`, `BarChart`, `ComposedChart` and `CandlestickChart` take a `syncId`. Charts on the page that share one move together, so small multiples read across.

- Hovering or stepping through one chart shows the same index value's readout and mark on the others. They match by value, not by position, so a chart without that value shows nothing.
- Leaving the plot, Escape, or letting go of a pin clears them all. A pin stays on the chart that made it, and only that chart's live region speaks.
- charts-core's `ChartInteraction` gains an optional `valueAt(i)`, the index value of step `i`; a custom renderer that provides it can follow a group too.
