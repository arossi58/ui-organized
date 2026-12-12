---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Chart text is larger, and every chart takes a `textSize` to set it: `"sm"`, `"md"` (the default) or `"lg"`, in React, Svelte, Vue and Angular. It is named `textSize`, not `size`, because ScatterChart's `size` already names the field that sizes its bubbles.

- **Larger by default:** the plot's text (axis ticks, value, data, reference, node and cell labels, and a scale legend's numbers) is 12px, up from 10px. The legend and the Table toggle are 14px, up from 12px. Charts whose labels no longer all fit show fewer of them, so expect the visual baselines for every chart to change.
- **`"sm"`** keeps the old 10px and 12px for dense dashboards, and **`"lg"`** sets 14px and 16px for a chart read from further away. Each step is a type token (`caption`, `body-small`, `body-medium` and `body-large`), so a theme's type scale carries through. The caption, the readout and the table keep their sizes.
- **Evenly spaced axis labels:** when an axis has too little room for every tick label, it now shows every second, third or k-th label instead of leaving uneven gaps.
- **Every row keeps its name:** a category axis whose labels stack (a horizontal bar chart's categories, a heatmap's rows, a Gantt chart's tasks, a funnel's steps, a ridgeline's groups) shows every label whenever its rows have room for one, wrapped lines included, and thins them only when they don't.
- **Sparkline** draws no text, and takes no `textSize`.

charts-core exports the `ChartTextSize` type, and `chartRootClass(kind, textSize)` adds `chart--text-sm` or `chart--text-lg` to the figure. Two new CSS variables on `.chart`, `--chart-text-plot` and `--chart-text-legend` (each with a `--chart-leading-*` partner), set the sizes, and a theme can override them.
