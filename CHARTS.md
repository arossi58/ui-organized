# Charts

The chart packages (`@ui-organized/charts-core` plus one adapter per library) are
being built in stages. This file grows with them; for now it records the part
that already ships: the chart colour tokens.

## The palette

Charts draw from eleven semantic tokens, in both themes:

| Token                                 | What it colours                                   |
| ------------------------------------- | ------------------------------------------------- |
| `--color-chart-1` … `--color-chart-8` | Series, assigned in this order, never cycled      |
| `--color-chart-other`                 | Every series past the eighth, folded into "Other" |
| `--color-chart-grid`                  | Gridlines behind the data                         |
| `--color-chart-axis`                  | Axis and baseline rules                           |

`--color-chart-grid`, `--color-chart-axis` and `--color-chart-other` are `grey.*`
steps, so they follow the neutral chosen in the Theme Builder. The eight series
hues are fixed core families and do not follow the brand.

### Why the slots are what they are

The series colours were not picked by eye. Each slot was snapped to the core
family step nearest a validated reference palette, then nudged until every check
below passed in both modes. Each slot keeps one family in both modes, stepped
for its surface:

| Slot | Family    | Light | Dark |
| ---- | --------- | ----- | ---- |
| 1    | aqua      | 1200  | 1300 |
| 2    | meteor    | 1000  | 1200 |
| 3    | scooter   | 1200  | 1300 |
| 4    | dough     | 1100  | 1300 |
| 5    | passion   | 800   | 1000 |
| 6    | malachite | 1600  | 1500 |
| 7    | lapis     | 1000  | 800  |
| 8    | cinnabar  | 1100  | 1300 |

The checks, all in OKLab ΔE ×100. Colour-blind vision is simulated as
protanopia and deuteranopia (Machado, Oliveira and Fernandes, 2009) at full
severity.

- **Lightness band:** OKLCH L between 0.43 and 0.78 in light mode, and between 0.48 and 0.70 in dark. **Chroma** of at least 0.10, so a hue never reads as grey.
- **Neighbours stay apart:** ΔE of at least 8 under colour-blind simulation, and 15 or more with full colour vision. Neighbouring slots are what a stacked bar, a grouped bar or two adjacent lines put side by side, so **the order is part of the palette**. The worst neighbours today are 11.2 (light) and 9.0 (dark).
- **The first three pass pairwise,** for charts where any two series can touch.
- **Slot 1 clears 3:1** on the chart surface, since it colours every single-series chart.
- **Reserved hues stay out:** no status family (lima, cerulean, caribbean, candlelight, cerise, crimson) and not `mars`, the default brand. A series must never look like a success or an error.

In light mode slots 2–5 sit below 3:1 on the surface. That is allowed because
no chart relies on colour alone: every chart has a legend for two or more
series and a table view.

`packages/utils/src/chartPalette.test.ts` re-runs these checks against the
semantic map. To change a slot, keep its family, try the neighbouring steps, and
re-run that test. Swapping families or reordering slots needs the whole set
re-validated, not just the slot you touched.
