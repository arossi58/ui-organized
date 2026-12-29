---
name: ui-data-viz
description: Charts, dashboards, metrics and sparklines. Use to choose a chart, fix a misleading or unreadable one, or colour data.
---

# Data visualisation

Write the sentence the chart should prove, such as "Sales in the north overtook the south in May".
The sentence picks the chart, and usually becomes its title.

## Which form

| Question | Use | Avoid |
| --- | --- | --- |
| What's the number? | Stat with a comparison | A chart of one value |
| How has it changed? | Line. Bars for a few periods | Area for several overlapping series |
| Which is biggest? | Bars, sorted, horizontal for long names | Pie |
| How does it split? | Stacked bar, or donut with up to 5 parts | Pie with many slices |
| Do they move together? | Scatter | Two y-axes |
| How is it spread? | Histogram, box plot | An average alone |
| Compared with a target? | Bar with a marker, or meter | Speedometer |
| Exact values? | Table | |

For flows, funnels, forecasts, heatmaps, prices, networks or maps, read
[references/more-charts.md](references/more-charts.md).

Use the project's chart library. In a UI Organized project that's `@ui-organized/<library>-charts`:
check the component's spec for its data shape. Its series colours already follow the theme.

## Drawing it honestly

- Bars start at zero. Lines don't have to, but say so when they don't.
- One y-axis. For two units, use two charts sharing an x-axis.
- Even time steps. Show gaps as gaps, not as zero.
- Say the unit, the period, the source and when it was updated.
- Few gridlines, light ones. No 3D, shadows or gradients on data.
- Label lines directly at their end when there's room. Otherwise put the legend in the order of the data.

## Colour

- Categories: distinct hues, at most 6 to 8, then group the rest as "Other". Same category, same
  colour, everywhere in the product.
- Amounts: one hue, light to dark. Either side of a midpoint: two hues with a neutral middle.
- Highlight one series and grey the rest when the point is about one.
- 3:1 against the background, in every mode. Never rely on hue alone: add labels, dashes or shapes.
- Red and green mean bad and good to many readers, so don't use them for plain categories.

## Behaviour

- Tooltips add precision. The message must be readable without one, on touch and on paper.
- Keyboard users can move through points. Every chart has a text summary and a table view.
- Design loading, empty, one point, and far too many points. Past roughly a thousand marks, draw on
  canvas or thin the data, keeping its peaks and dips. Bin a dense scatter plot.
- On a phone: fewer ticks, shorter labels, horizontal bars. Don't shrink the desktop chart.

## Dashboards

Numbers first, then trends, then breakdowns, then rows. One filter bar for everything it affects.
A tile that doesn't change a decision goes.
