import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const radialChartUsage: UsageGuide = {
  slug: "radial-chart",
  codeName: "RadialChart",
  summary:
    "Values round a clock face: each row is a spoke, clockwise from the top, so a cycle such as the hours of a day reads as it turns. Bars stand in each row's wedge, or each series is a line closed round the dial, and hovering a wedge reads every series in it.",
  useWhen: [
    "The rows are a cycle that wraps round, such as the hours of a day, the days of a week or the months of a year.",
    "Where the cycle peaks matters more than exact values, such as the busy hours of a support queue.",
    "One or two series share the dial, such as weekdays beside weekends.",
  ],
  avoid: [
    {
      text: "For values that don't wrap round, such as a year-on-year trend, where the last row has no reason to sit beside the first.",
      instead: ["line-chart", "bar-chart"],
    },
    {
      text: "For exact comparisons between rows, which bars from a straight baseline show more exactly than wedges that widen outwards.",
      instead: ["bar-chart"],
    },
    {
      text: "For several items scored on different measures, where each spoke is a measure rather than a step in a cycle.",
      instead: ["radar-chart"],
    },
  ],
  guidance: [
    {
      do: "Put a cycle round the dial, in its own order, starting at the top, as the hours of a day run round a clock.",
      dont: "Put rows with no cycle round it, such as products, where the order and the circle mean nothing.",
      example: "cycle",
    },
    {
      do: "Draw one or two series as bars, or up to three as lines with `variant`.",
      dont: "Put four or more series' bars in every wedge, where each bar is too thin to follow round the dial.",
      example: "series",
    },
    {
      do: "Keep each row's name short, such as an hour or a month, so the names fit round the rim.",
      dont: "Use long names, which leave most spokes unnamed and shrink the dial to fit the few that are written.",
      example: "names",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Name each row as readers know the cycle, such as 09:00 or Mar.",
    'Say what is counted and over what period in the description, such as "Average tickets opened in each hour".',
    "Name series the way readers know them, not by their field names.",
  ],
  related: [
    { slug: "bar-chart", when: "rows are compared exactly, from a straight baseline." },
    { slug: "line-chart", when: "a trend runs from a start to an end rather than round a cycle." },
    { slug: "radar-chart", when: "items are scored on several measures that share one scale." },
  ],
};
