import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const donutChartUsage: UsageGuide = {
  slug: "donut-chart",
  codeName: "DonutChart",
  summary:
    "Parts of one whole, as slices of a ring or wedges of a pie, round a full turn or across the top half. Past eight slices the smallest fold into Other, and the table lists every slice with its value and share.",
  useWhen: [
    "One total splits into a few parts of clearly different sizes.",
    "The share of the whole matters more than the exact amounts.",
    'A short, wide space such as a dashboard row, where a half donut (`angle="half"`) draws twice as large as a full ring.',
  ],
  avoid: [
    {
      text: "For parts of close sizes, which angles make hard to tell apart.",
      instead: ["bar-chart"],
    },
    {
      text: "For the same parts compared across periods, which a stacked bar chart shows.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Keep to a few slices, and let the long tail fold into Other.",
      dont: "Split the ring into many thin slices that no reader can compare.",
      example: "slices",
    },
    {
      do: "Put the total in the middle, with a short label.",
      dont: "Leave the reader to add the slices up.",
      example: "center",
    },
    {
      do: 'Choose a pie (`shape="pie"`) for two or three parts, where one part against the rest is the story.',
      dont: "Choose a pie for many parts, whose wedges narrow to the centre until the small ones are slivers.",
      example: "pie",
    },
    {
      do: "Draw the top half in a short row, where the ring can take the row's full height as its radius.",
      dont: "Squeeze a full ring into a short row, where it shrinks to a small circle with room to spare.",
      example: "half",
    },
    {
      do: 'Choose the brand palette (`palette="brand"`) for up to four parts, each in a shade of the brand.',
      dont: "Choose the brand palette for a long breakdown, which it folds to three parts and Other.",
      example: "palette",
    },
    {
      do: "Turn on `exportable` where readers take the chart elsewhere, such as into a report or a slide. The SVG and PNG files carry the label, the legend and the plot.",
      dont: "Turn on downloads for every chart on a dashboard, so each one carries two more buttons that few readers use.",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Name slices the way readers know them.",
    "Keep the label in the middle to a word or two.",
  ],
  related: [
    { slug: "bar-chart", when: "the parts are close in size, or compared across periods." },
    { slug: "stat", when: "one share is the whole story." },
  ],
};
