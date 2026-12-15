---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Line, area, vertical bar, composed and candlestick charts take a `zoom` prop: a brush strip under the plot, Ctrl or Cmd with the wheel, and `+`, `-` and `0` on the focused plot pick the stretch of the index drawn.

- The range is `zoomRange` (React `onZoomRangeChange`, Svelte `bind:zoomRange`, Vue `v-model:zoom-range`, Angular `[(zoomRange)]`) or `defaultZoomRange`, both ends included, in index values, or `null` for every row.
- While zoomed, a Reset zoom button (`zoomResetLabel`) joins the controls. Each new range is announced, and the arrow keys past either end move the range by a row.
- The axes, readouts and keyboard steps follow the range; the table keeps every row. With `window`, the window is where a zoomable chart starts.
- Brush and the range code are a separate entry, `@ui-organized/charts-core/zoom`, loaded only when a chart turns `zoom` on, so charts that never zoom do not pay for it.
