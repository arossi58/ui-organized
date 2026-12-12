---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`GanttChart` is new, in React, Svelte, Vue and Angular (`figure[uioGanttChart]`). It shows tasks as bars across time, a row each, from when each starts to when it ends.

- **Tasks:** each row of `data` is a task, named by `index`, with `start` and `end` fields holding a `Date`, ms since the epoch, or a date string (a date alone is local midnight). Tasks read down in the data's order. A task that ends as it starts is a milestone, drawn as a square; one missing either end keeps its row with no bar.
- **Groups:** `group` colours tasks by palette slot, with a legend that hides a group's bars while its rows stay put.
- **The time axis** is ticked on whole hours, days, Mondays, months or years in the reader's time zone, each tick written to its interval.
- **References** mark times across the plot: a "Today" line, a code-freeze band.
- **The plot grows with the tasks:** `height` is the least it takes, and past 32px a task it grows to fit.
- **Readouts:** the pointer reads the task in its row, with its group, start, end and duration, and the other bars step back. A click pins the readout, and the keyboard steps through the tasks.
- **The table** lists each task's group, start, end and duration (`indexLabel`, `groupLabel`, `startLabel`, `endLabel`, `durationLabel`); `dateFormat` writes the times.

charts-core exports `ganttChartModel`, `ganttRenderer`, and the `GanttChartInput`, `GanttChartSpec` and `GanttDateFormat` types. The React, Svelte and Vue packages re-export `GanttDateFormat`.
