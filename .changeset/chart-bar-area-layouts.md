---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Bar charts gain two layouts and value labels. Area charts gain three layouts. Both are in React, Svelte, Vue and Angular.

- **Bar `layout`:** `expanded` stacks each row to 100%, on a percent axis. `diverging` puts the first half of the series below 0 and the rest above. With an odd count, the middle series straddles 0. Diverging bars are coloured from the diverging scale, for answers on a scale.
- **`valueLabels` on bar charts:** names each bar's value at its end, or each stack's total. Labels that would overlap are left out.
- **AreaChart `layout`:** the default `overlap` is the light wash under each line, as before. `stacked` and `expanded` draw solid bands with a 2px surface gap between them, keyed with squares in the legend. `stream` stacks the bands around a moving centre line, with no value axis.
- **Readouts:** an expanded chart's readout gives each value with its share of the row.
- **Axis precision:** the value axis now writes every tick to the same precision.

charts-core exports `ChartAreaLayout`, and `ChartBarLayout` gains `"expanded"` and `"diverging"`.

Also fixed: a stacked bar's hover readout showed "–" and no title.
