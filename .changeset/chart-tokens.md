---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
---

Chart colour tokens, for the chart packages to come and for anything else that draws data.

- `--color-chart-1` to `--color-chart-8`: eight series hues in a fixed order, in light and dark. They were chosen so neighbouring series stay apart for colour-blind readers, and they avoid the status hues and the default brand. Assign them in order and never cycle them.
- `--color-chart-other`: the grey for series folded into "Other" past the eighth.
- `--color-chart-grid` and `--color-chart-axis`: gridlines and axis rules.
- The grey tokens follow the neutral chosen in the Theme Builder, and its exports include all eleven. `semanticColorMap` carries them, and a new palette test holds the series hues to the checks they were chosen by. CHARTS.md explains the palette.
