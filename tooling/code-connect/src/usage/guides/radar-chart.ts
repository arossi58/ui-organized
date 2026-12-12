import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const radarChartUsage: UsageGuide = {
  slug: "radar-chart",
  codeName: "RadarChart",
  summary:
    "A few items scored on the same handful of measures, each drawn as a polygon over spokes that share one scale, so their profiles compare at a glance. Rings mark the values out from 0 at the centre, and hovering near a spoke reads every series on it.",
  useWhen: [
    "Two or three items are compared on the same five to eight measures, such as releases scored on speed, support and price.",
    "The overall shape matters more than any one value: where each item is strong and where it is weak.",
    "Every measure is on one scale, such as a score out of 5, so each spoke reads the same way.",
  ],
  avoid: [
    {
      text: "For measures in different units, such as a price beside a score, which one scale can't hold.",
      instead: ["dot-chart"],
    },
    {
      text: "For one measure over time, where a line joins the values in order.",
      instead: ["line-chart"],
    },
    {
      text: "For ranking many items on one measure, which bars from a common baseline show more exactly.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Compare two or three series, so each polygon can be followed all the way round.",
      dont: "Overlay five or more, where the polygons cover one another and no one shape can be followed.",
      example: "series",
    },
    {
      do: "Keep to five to eight measures, each named in a word or two.",
      dont: "Give every measure you have a spoke, which crowds the names round the rim and shrinks the plot to fit them.",
      example: "spokes",
    },
    {
      do: "Put every measure on one scale and fix the outer ring with `max`, such as 5 for a score out of 5.",
      dont: "Mix units on the spokes, such as a count beside a score, where the largest unit pushes every other value to the centre.",
      example: "scale",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Name each spoke as the measure readers know, in a word or two.",
    'Say the scale in the description, such as "Average score out of 5".',
    "Name series the way readers know them, not by their field names.",
  ],
  related: [
    {
      slug: "dot-chart",
      when: "values are compared measure by measure, along an axis that reads them exactly.",
    },
    { slug: "bar-chart", when: "one measure is compared across many items." },
  ],
};
