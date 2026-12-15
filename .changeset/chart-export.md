---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Charts can be saved as SVG or PNG. Set `exportable` on any framed chart (every chart but the Sparkline) and its controls end in a Download group, an SVG and a PNG button after the table toggle.

- The file is the chart as a reader sees it: the label as a title, the legend entries shown (or the scale legend), and the plot, on the chart's surface. Hidden series stay out, and in table view the chart is still what is saved.
- The file is named after the label (`revenue-by-month.svg`), or `exportFilename`. `exportLabel`, `exportSvgLabel` and `exportPngLabel` translate the group's name and the buttons.
- A PNG is drawn at the screen's pixel ratio, at least 2x. It can't load webfonts, so its text is in the first installed font of the page's stack.
- The download code loads on the first click, from the new `@ui-organized/charts-core/download` entry (about 6.5 KB gzip). charts-core also exports `chartToSvg`, `chartToPng`, `downloadChart` and `chartFileName`.
