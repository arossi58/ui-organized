---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Charts take a `palette` prop: `"categorical"` (the default, fourteen slots led by the brand) or `"brand"`, four shades of the theme's brand.

- With `palette="brand"`, the series are `--color-chart-brand-1` to `--color-chart-brand-4`, a fifth series onwards takes the categorical palette from slot 2 (`--color-chart-2`, `--color-chart-3` and on; slot 1 is the brand), and the sequential scale (heatmaps, maps, hexbins) is `--color-chart-brand-seq-1` to `--color-chart-brand-seq-7`. The diverging scale stays fixed.
- It works by a class on the chart's root, `chart--palette-brand`, that remaps the slot tokens, so legends, readouts and tables follow with no other change.
- A donut and a waffle keep three parts and fold the rest into Other, instead of seven.
- `serializeChartSvg(..., { tokens: true })` names a branded chart's marks by the brand tokens, so a pasted chart binds the brand variables.
- charts-core's token contract now requires the brand tokens. A theme exported from the Theme Builder before this release has none of them, so a branded chart on it draws in the default brand's shades. Export the theme again to give it its own.

Use it for one to four series on a branded page. For more series, keep the categorical palette.
