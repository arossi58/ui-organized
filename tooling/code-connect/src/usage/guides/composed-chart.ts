import type { UsageGuide } from "../types.js";
import { ZOOM_CHART_ACCESSIBILITY, ZOOM_GUIDANCE } from "./line-chart.js";

export const composedChartUsage: UsageGuide = {
  slug: "composed-chart",
  codeName: "ComposedChart",
  summary:
    "Bars, lines and areas over one index, for measures read together, such as sessions with the share of them that converted. A series in other units can be read against a second value axis on the right, whose ticks fall on the left axis' gridlines.",
  useWhen: [
    "Two measures of the same periods are read together, such as a count and the rate that goes with it.",
    "Amounts in each period are read against a rate or an average that runs through them, drawn as a line over the bars.",
    "Many rows, where the reader picks the stretch to read closely: turn on zoom.",
  ],
  avoid: [
    {
      text: "For several series of one kind, all amounts or all trends, which one mark shows more plainly.",
      instead: ["bar-chart", "line-chart"],
    },
    {
      text: "For two measures that are not read together, which belong in two charts side by side.",
      instead: ["line-chart"],
    },
    {
      text: "For how two measures relate across many things rather than over time, which a scatter plots one against the other.",
      instead: ["scatter-chart"],
    },
  ],
  guidance: [
    {
      do: 'Put a measure in other units, such as a rate beside a count, on the right axis (`axis: "secondary"`) with its own format.',
      dont: "Read a rate against a count's axis, where it lies flat along zero.",
      example: "secondary-axis",
    },
    {
      do: "Keep measures in the same units on one axis, so their heights compare directly.",
      dont: "Give a same-units series a right axis of its own, where its scale makes it look as large as the other.",
      example: "one-axis",
    },
    {
      do: "Draw amounts as bars and a rate or an average as a line over them, so each reads by its own mark.",
      dont: "Draw both as bars, where the rate's bars crowd the amounts' and the two read as one kind of thing.",
      example: "marks",
    },
    ZOOM_GUIDANCE,
  ],
  accessibility: ZOOM_CHART_ACCESSIBILITY,
  content: [
    'Name each series in the words readers use. The legend adds "(right axis)" to a series on the right, and `secondaryAxisLabel` changes those words.',
    "Put both measures' units in the description, such as sessions and conversion rate, by month.",
    "Name a reference for what it marks, such as Target, since the axis already says its value.",
  ],
  related: [
    { slug: "bar-chart", when: "every series is an amount, read by its bar." },
    { slug: "line-chart", when: "every series is a trend over time." },
  ],
};
