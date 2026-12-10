---
"@ui-organized/charts-core": minor
"@ui-organized/react-charts": minor
"@ui-organized/svelte-charts": minor
"@ui-organized/vue-charts": minor
"@ui-organized/angular-charts": minor
---

Donut charts can draw a pie or a half donut, and a sparkline can draw columns. All three are in React, Svelte, Vue and Angular.

- **DonutChart `shape="pie"`:** wedges that meet at the centre. A pie has no hole, so it shows no `centerValue` or `centerLabel`.
- **DonutChart `angle="half"`:** the top half of the ring, or of the pie, with its flat side on the plot's foot. It takes the plot's whole height as its radius, so it is twice the size of a full ring of the same height. The readout, keyboard and table work as on a full donut.
- **Sparkline `variant="bar"`:** a column per value, grown from 0, for counts in separate periods such as orders a day.

charts-core exports `ChartDonutShape` and `ChartDonutAngle`, and `ChartSparklineVariant` gains `"bar"`.

A chart no longer draws into a plot that has left the document. In React, a page's charts are destroyed only after its DOM is removed, and a draw Unovis had scheduled could land in between, logging `<tspan> attribute dy: Expected length, "NaNem"` errors on navigating away from a page of charts.
