import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const areaChartUsage: UsageGuide = {
  slug: "area-chart",
  codeName: "AreaChart",
  summary:
    "A line chart with a light wash under each line, for volumes over time. The washes overlap rather than stack, so every series still reads from zero, and a table view holds the same numbers.",
  useWhen: [
    "One volume changes over time, and the filled area helps the size of the change read at a glance.",
    "Two series are compared and their overlap is worth seeing.",
  ],
  avoid: [
    {
      text: "For more than two or three series, where overlapping washes mix into a muddy grey.",
      instead: ["line-chart"],
    },
    {
      text: "For parts that add up to a whole, which a stacked bar chart shows directly.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Fill under one or two series.",
      dont: "Fill under many lines, so the washes blend and no series stands out.",
      example: "series",
    },
    {
      do: "Keep the value axis starting at zero, so the filled area is honest about size.",
      dont: "Start the axis above zero, which makes a small change look large.",
      example: "baseline",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Write the label in sentence case, without a trailing colon.",
    "Put the unit or the period in the description.",
  ],
  related: [
    {
      slug: "line-chart",
      when: "there are more series, or the shape matters more than the volume.",
    },
    { slug: "sparkline", when: "the trend sits beside a number with no room for axes." },
  ],
};
