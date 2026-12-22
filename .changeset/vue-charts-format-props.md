---
"@ui-organized/vue-charts": patch
---

Vue charts accept an object for every format prop without a warning. `valueFormat`, `secondaryValueFormat`, `sizeFormat`, `indexFormat`, `xFormat`, `yFormat` and Gantt's `dateFormat` take `Intl` format options or a function, but the published components declared them function-only, so `:value-format="{ style: 'currency', currency: 'USD' }"` logged "Invalid prop: type check failed", though the chart rendered correctly. They now declare both (#219). The exported `ChartValueFormat`, `ChartIndexFormat` and `GanttDateFormat` types are unchanged.
