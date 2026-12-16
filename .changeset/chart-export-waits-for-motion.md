---
"@ui-organized/charts-core": patch
"@ui-organized/react-charts": patch
"@ui-organized/svelte-charts": patch
"@ui-organized/vue-charts": patch
"@ui-organized/angular-charts": patch
---

An export right after a series is hidden no longer draws that series. The SVG and PNG now wait for the plot to finish moving, so the file matches what the chart shows.
