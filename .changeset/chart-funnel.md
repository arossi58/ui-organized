---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

`FunnelChart` is new, in React, Svelte, Vue and Angular (`figure[uioFunnelChart]`). It shows how many reach each stage of a process, such as visits to sign-ups to paid plans, or a hiring pipeline.

- **Stages:** each row of `data` is a stage, in order, and `value` holds how many reached it. Each stage is a bar centred on one line, so the whole narrows like a funnel, with a band joining it to the next.
- **Shares:** each stage's conversion is its share of the stage before, written in the band between them (`conversionLabels`, on by default). Its overall share is of the first stage. `conversionLabel` and `overallLabel` rename them.
- **Value labels** (`valueLabels`, on by default) sit past each bar's end. A label or share that doesn't fit is left out, and the readout and the table still give it.
- **One colour:** every stage takes palette slot 1, and the legend is left out unless `legend` asks for it.
- **Orientation:** horizontal by default, with each stage's name on its own row. `orientation="vertical"` runs the stages across.
- **Readouts:** the pointer reads the stage in its row, anywhere along it, with its value, conversion and overall share. A click pins the readout, and the keyboard steps through the stages.
- **The table** lists each stage's value, conversion and overall share.

charts-core exports `funnelChartModel`, `funnelRenderer`, and the `FunnelChartInput` and `FunnelChartSpec` types.
