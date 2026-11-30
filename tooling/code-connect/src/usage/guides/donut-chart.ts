import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const donutChartUsage: UsageGuide = {
  slug: "donut-chart",
  codeName: "DonutChart",
  summary:
    "Parts of one whole, as slices of a ring, with an optional total in the middle. Past eight slices the smallest fold into Other, and the table lists every slice with its value and share.",
  useWhen: [
    "One total splits into a few parts of clearly different sizes.",
    "The share of the whole matters more than the exact amounts.",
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
