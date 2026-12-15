---
"@ui-organized/charts-core": patch
"@ui-organized/react-charts": patch
"@ui-organized/svelte-charts": patch
"@ui-organized/vue-charts": patch
"@ui-organized/angular-charts": patch
---

Chart pointer, touch and keyboard fixes, in React, Svelte, Vue and Angular.

- **Linked cursors** now follow the pointer over a bar chart. Before, a hovered bar left the other charts blank.
- **Taps** pin the row under the tap on line, area and composed charts. Before, a tap pinned the row from the tap before it.
- **Candlesticks** show and pin the candle under a tap, as a click does.
- **Escape** on a chart's plot acts on that chart only.
- **A zoomed bar chart** keeps its readout and highlighted bar while the arrow keys move the range.
