---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Line, area, bar and donut charts can be read from the keyboard, and their readouts can be pinned. The plot is now one tab stop. The arrow keys step through its readouts in table order, and Home and End jump to the ends. Each step is announced in a polite live region. Enter pins the readout shown, and Escape clears it. A click on a mark pins its readout too. A pinned readout stays when the pointer leaves, and its text can be selected.

The frame gains a `.chart__stage` around the plot. Inside it, next to the plot, sit a focus surface (`.chart__focus`), its hint and a live region (`.chart__live`). New props in all four libraries: `keyboard` (default true) and `keyboardHint`, which translates the hint. A chart with `tooltip` off has no readouts, so it takes no focus. charts-core exports `ChartInteraction`, which a renderer implements to support the keyboard, and `readoutText`.
