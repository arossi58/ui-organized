# @ui-organized/charts-core

## 6.3.0

### Minor Changes

- 822aecb: Charts: line, area, bar and donut charts and a sparkline, drawn by Unovis, in two new packages.
  - **`@ui-organized/react-charts`**: `LineChart`, `AreaChart`, `BarChart` (`layout` grouped or stacked, `orientation` vertical or horizontal), `DonutChart` (`centerLabel`, `centerValue`) and `Sparkline` (for a Stat's `chart` slot). Import `@ui-organized/react-charts/styles` after the component styles.
  - **Shared props**: `label` (required), `description`, `captionVisible`, `data`, `index`, `indexLabel`, `series` (`{ key, label, color?, format? }`, in colour order), `hiddenSeries` / `defaultHiddenSeries` / `onHiddenSeriesChange`, `view` / `defaultView` / `onViewChange`, `tableToggle`, `legend`, `height`, `loading`, `empty`, `valueFormat`, `indexFormat`, `locale`, `tooltip`, `yDomain`, `grid`.
  - **Accessible by default**: each chart is a named figure with a real table of its data, always in the page and shown on demand; the drawing is hidden from screen readers. Legend entries are toggle buttons. A Sparkline is an image named with its trend.
  - **Colour**: series take `--color-chart-1` to `--color-chart-14` in order and keep them when others are hidden; past fourteen they turn grey, and a donut keeps eight slices and folds the smallest into Other.
  - **Theming**: a chart follows its theme's spacing, radius and type, plot included: bar ends and donut corners take the radius tokens, the plot's padding the spacing tokens, and every label the type tokens. A theme change redraws the plot. Series colours stay the palette's. A `Sparkline` can take `color="brand"`.
  - **`@ui-organized/charts-core`**: the framework-neutral half every adapter shares, with the one Unovis mount (`mountChart`), the models and formatters, the stylesheet, and `@ui-organized/charts-core/testing` for jsdom.

### Patch Changes

- Updated dependencies [eac425a]
- Updated dependencies [dd85153]
- Updated dependencies [8d35c6a]
- Updated dependencies [b50eb13]
- Updated dependencies [7766c5f]
- Updated dependencies [67a26fb]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [b5607b0]
- Updated dependencies [61d98cd]
- Updated dependencies [f4c4b2d]
  - @ui-organized/tokens@3.6.0
