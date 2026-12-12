---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
---

Charts take the theme's brand colour. Slot 1 of the chart palette, `--color-chart-1`, is now the brand, so a single-series chart is drawn in the brand.

- Slot 1 is the step a primary button rests on, walked to 3:1 on the surfaces when it falls short. `--color-chart-brand` is the same colour.
- Slots 2 to 14 are chosen for the brand by the palette's existing checks, so every brand keeps its series apart for colour-blind and full-colour readers. `resolveSemanticColors` and `resolveSemanticRefs` choose them, so the Theme Builder previews and exports them. The shipped CSS holds the palette for `mars`, the default brand, so every chart's colours change in this release.
- `--color-chart-other` steps toward contrast from grey 1500 when that is too close to the brand.
- New tokens for a brand palette: `--color-chart-brand-1` to `--color-chart-brand-4`, four shades of the brand that stay apart from each other, and `--color-chart-brand-seq-1` to `--color-chart-brand-seq-7`, the sequential scale in the brand's hue. Nothing draws with them yet. A `palette` prop on the charts will switch a chart to them.

The sequential and diverging scales stay fixed. CHARTS.md explains the checks under "The palette".
