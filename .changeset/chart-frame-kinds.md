---
"@ui-organized/charts-core": minor
---

New types `ChartFrameKind`, the kinds drawn inside a chart frame, and `ChartLegendShape`, which adds a `"point"` key (a dot, in the legend and the hover readout) beside `"line"` and `"rect"`. Every chart in React, Svelte, Vue and Angular now passes its own renderer to `mountChart`; nothing a chart draws or takes changes.
