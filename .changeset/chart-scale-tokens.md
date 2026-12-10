---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
---

Chart scale tokens, for charts that colour by value, such as heatmaps and choropleth maps.

- `--color-chart-seq-1` to `--color-chart-seq-7`: a sequential scale for amounts, least to most. It is one hue, aqua, running away from the surface: pale to dark in light mode, dark to light in dark mode.
- `--color-chart-div-1` to `--color-chart-div-9`: a diverging scale for values either side of a middle, such as change. Four steps of red run below a grey midpoint, `--color-chart-div-5`, and four of blue above it.
- Each step stays apart from the next for colour-blind and full-colour readers, and the strong ends clear 3:1 on the chart surface. The palest sequential step still shows on the surface under every neutral and tint strength. The midpoint is a `grey.*` step, so it follows the neutral chosen in the Theme Builder; the hues are fixed and don't follow the brand.
- `semanticColorMap` carries all sixteen, so the Theme Builder previews and exports them, and `chartPalette.test.ts` holds them to the checks they were chosen by. CHARTS.md explains them under "The scales".

Nothing in the chart packages draws with them yet, so no theme needs them until a chart that colours by value ships.
