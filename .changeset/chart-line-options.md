---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Line charts gain five props, for slope, bump, live and uncertainty charts. All five are in React, Svelte, Vue and Angular.

- **`points`:** a dot at every value, ringed in the surface colour.
- **`endLabels`:** names each series, with its last value, beside its line's last point. Labels that would overlap move apart, and the plot makes room for them.
- **`yReverse`:** runs the value axis downwards, so a rank's first place is at the top.
- **`window`:** draws only the last `window` rows, so a live chart keeps a fixed span as rows arrive. The table holds the same rows.
- **`bands`:** a range around a series' line, such as a forecast's interval, read from two fields of each row. Each band is drawn as a tint of its series' colour, and is listed in the readout and as a table column. A row missing a bound has a gap.

charts-core exports `ChartSeriesBand`, the shape of a band.
