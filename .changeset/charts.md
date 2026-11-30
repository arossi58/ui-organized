---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
---

Charts: line, area, bar and donut charts and a sparkline, drawn by Unovis, in two new packages.

- **`@ui-organized/react-charts`**: `LineChart`, `AreaChart`, `BarChart` (`layout` grouped or stacked, `orientation` vertical or horizontal), `DonutChart` (`centerLabel`, `centerValue`) and `Sparkline` (for a Stat's `chart` slot). Import `@ui-organized/react-charts/styles` after the component styles.
- **Shared props**: `label` (required), `description`, `captionVisible`, `data`, `index`, `indexLabel`, `series` (`{ key, label, color?, format? }`, in colour order), `hiddenSeries` / `defaultHiddenSeries` / `onHiddenSeriesChange`, `view` / `defaultView` / `onViewChange`, `tableToggle`, `legend`, `height`, `loading`, `empty`, `valueFormat`, `indexFormat`, `locale`, `tooltip`, `yDomain`, `grid`.
- **Accessible by default**: each chart is a named figure with a real table of its data, always in the page and shown on demand; the drawing is hidden from screen readers. Legend entries are toggle buttons. A Sparkline is an image named with its trend.
- **Colour**: series take `--color-chart-1` to `--color-chart-8` in order and keep them when others are hidden; past eight they turn grey, and a donut folds its smallest slices into Other.
- **`@ui-organized/charts-core`**: the framework-neutral half every adapter shares, with the one Unovis mount (`mountChart`), the models and formatters, the stylesheet, and `@ui-organized/charts-core/testing` for jsdom.
