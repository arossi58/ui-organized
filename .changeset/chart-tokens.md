---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
---

Chart colour tokens, for the chart packages to come and for anything else that draws data.

- `--color-chart-1` to `--color-chart-14`: fourteen series colours in a fixed order, in light and dark, the last few including two tinted neutrals. They were chosen so every pair a chart puts side by side stays apart for colour-blind readers and no two slots look alike, and they avoid the status hues and the default brand. Assign them in order and never cycle them.
- `--color-chart-other`: the grey for series folded into "Other" past the fourteenth.
- `--color-chart-brand`: a sparkline in the brand colour, at the step a primary button uses, so it follows the brand chosen in the Theme Builder.
- `--color-chart-grid` and `--color-chart-axis`: gridlines and axis rules.
- The grey tokens follow the neutral chosen in the Theme Builder, and its exports include all eighteen. `semanticColorMap` carries them, and a new palette test holds the series hues to the checks they were chosen by. CHARTS.md explains the palette.
