import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const scatterChartUsage: UsageGuide = {
  slug: "scatter-chart",
  codeName: "ScatterChart",
  summary:
    "How two measures relate, a point per row placed by one across and one up. A third measure can size each point as a bubble and a category can colour them; the pointer reads the nearest point, and the table lists every one.",
  useWhen: [
    "Two measures of the same things are compared, to show whether they rise together.",
    "A cluster or an outlier matters more than any single value.",
    "A third measure belongs on the same points, which `size` draws as each bubble's area.",
  ],
  avoid: [
    {
      text: "For one measure over time, where a line joins the values in order.",
      instead: ["line-chart"],
    },
    {
      text: "For amounts compared across categories, which bars show more exactly.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Plot two measures of each thing, such as a campaign's spend and its revenue, so the reader sees whether they move together.",
      dont: "Plot one measure against time as loose points, which hides the order a line would show.",
      example: "relation",
    },
    {
      do: "Colour points by a category with a few values (`group`), each named in the legend.",
      dont: "Give every point a group of its own, which spends the palette and fills the legend with names.",
      example: "groups",
    },
    {
      do: "Size bubbles by a third measure, and say what size means in the description.",
      dont: "Size bubbles by a measure an axis already shows, which repeats it in a form that reads less exactly.",
      example: "bubble",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Name both axes with `xLabel` and `yLabel`, in the words readers use.",
    "Name each point with `index` when readers will look for a particular one.",
  ],
  related: [
    { slug: "line-chart", when: "one measure changes over time." },
    { slug: "bar-chart", when: "amounts are compared across categories." },
  ],
};
