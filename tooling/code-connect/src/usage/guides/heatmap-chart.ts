import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

const [NAMED, , KEYBOARD] = CHART_ACCESSIBILITY;

export const heatmapChartUsage: UsageGuide = {
  slug: "heatmap-chart",
  codeName: "HeatmapChart",
  summary:
    "A value for each pair of two categories, such as sessions by weekday and hour, as a grid of cells shaded from faint to strong by the value. A scale legend keys the shades, a missing value is left as an empty cell, and the table lists the grid row by row.",
  useWhen: [
    "Readers look for where values run high or low across two categories, such as the busiest hours of each day.",
    "Most pairs of the two categories have a value, so the grid is mostly full.",
    'Values are signed around 0, such as change against last year: `colorScale="diverging"` shades falls and rises apart.',
  ],
  avoid: [
    {
      text: "For exact comparisons between a few values, since shades are hard to read precisely.",
      instead: ["bar-chart"],
    },
    {
      text: "For how one value changes over time.",
      instead: ["line-chart"],
    },
    {
      text: "For how two measures of the same things relate.",
      instead: ["scatter-chart"],
    },
  ],
  guidance: [
    {
      do: 'Shade values above and below 0 with `colorScale="diverging"`, so a fall and a rise read as opposite colours.',
      dont: "Shade signed values on the sequential scale, where falls and rises are one colour and the biggest fall is the faintest cell.",
      example: "scale",
    },
    {
      do: "Leave a value you don't have out of the data, or as null, so its cell is drawn empty.",
      dont: "Fill a missing value with 0, so a day with no data reads as the quietest day.",
      example: "missing",
    },
    {
      do: "Write values in their cells with `valueLabels` when the grid is small enough for each to fit.",
      dont: "Turn on `valueLabels` for a dense grid, where a cell too small for its value is left without it.",
      example: "labels",
    },
  ],
  accessibility: [
    NAMED!,
    KEYBOARD!,
    "The scale legend's label and end values are text; its ramp of shades is hidden from screen readers, which read each value in the table.",
    "Shade never carries a value alone: each cell's value is in its readout and the table, and `valueLabels` writes it in the cell.",
    CHART_TEXT_SIZE,
  ],
  content: [
    'Say what the value is with `valueLabel`, such as "Sessions", since the scale legend and the readout name it.',
    'Name the rows with `yLabel`, such as "Day", for the table\'s first column.',
    'Say the period in the label or the description, such as "A typical week".',
  ],
  related: [
    {
      slug: "bar-chart",
      when: "readers compare a few values exactly rather than look for a pattern.",
    },
    { slug: "scatter-chart", when: "both categories are measures, so each pair is a point." },
  ],
};
