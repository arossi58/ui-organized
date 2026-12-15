import type { UsageGuide } from "../types.js";
import { ZOOM_CHART_ACCESSIBILITY, ZOOM_GUIDANCE } from "./line-chart.js";

export const areaChartUsage: UsageGuide = {
  slug: "area-chart",
  codeName: "AreaChart",
  summary:
    "Volumes over time, as a light wash under each line or as solid bands stacked into a total. Overlapping washes let every series read from zero; stacked bands show the parts of a total, expanded to shares or flowing as a stream. A table view holds the same numbers.",
  useWhen: [
    "One volume changes over time, and the filled area helps the size of the change read at a glance.",
    "Two series are compared and their overlap is worth seeing.",
    "Parts of a total change over time, and the total, the top edge of the stack, matters too.",
    "How a mix shifts matters more than its size: expanded to 100%, or as a stream.",
    "Many rows, such as a year of days, where the reader picks the stretch to read closely: turn on zoom.",
  ],
  avoid: [
    {
      text: "For more than two series that each need reading from zero, where overlapping washes mix into a muddy grey.",
      instead: ["line-chart"],
    },
    {
      text: "For a few periods, where bars compare each one more directly.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Overlap one or two series, and stack more as solid bands.",
      dont: "Overlap many washes, so they blend and no series stands out.",
      example: "series",
    },
    {
      do: "Keep the value axis starting at zero, so the filled area is honest about size.",
      dont: "Start the axis above zero, which makes a small change look large.",
      example: "baseline",
    },
    ZOOM_GUIDANCE,
  ],
  accessibility: ZOOM_CHART_ACCESSIBILITY,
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
