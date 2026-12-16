---
"@ui-organized/charts-core": patch
"@ui-organized/react-charts": patch
"@ui-organized/svelte-charts": patch
"@ui-organized/vue-charts": patch
"@ui-organized/angular-charts": patch
---

A tap now shows and pins the readout on every chart. Scatter, hexbin, dot, Gantt, waterfall, funnel, heatmap, histogram, density, ECDF, distribution, network, tree, waffle and globe charts read the mark under the tap from its point. Before, they waited for a pointer move that a tap never makes.
