---
"@ui-organized/charts-core": patch
---

Charts with thousands of categories draw in a fraction of the time. Every category was handed to Unovis as an axis tick, and its search for the labels that fit grows with the square of the tick count: a line chart of 5,000 text categories spent over a second fitting its labels, in all four libraries. A category axis is now given at most 200 ticks, an even set from the first, which Unovis thins further to the labels that fit. This applies to line, bar, area, composed, waterfall, funnel, dot, heatmap, Gantt and distribution charts. Charts with 200 categories or fewer are unchanged, as are stacked row names that all have room. Past 200 categories, a dot plot's row guides follow the thinned ticks.
