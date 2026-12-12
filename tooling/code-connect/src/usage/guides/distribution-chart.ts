import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

export const distributionChartUsage: UsageGuide = {
  slug: "distribution-chart",
  codeName: "DistributionChart",
  summary:
    "How the many values of one measure spread within each group, drawn as box plots, violins, ridgelines or a beeswarm of dots. The readout and the table give each group's count, least, quartiles, median, most and how many values lie past the whiskers.",
  useWhen: [
    "Each group holds many values of one measure, and readers need their spread, not only their average.",
    "Groups are compared by their medians and the middle half of their values, with the values far from the rest marked.",
    "Values may gather in two places, such as same-day and next-day, which an average or a box would hide.",
  ],
  avoid: [
    {
      text: "For one number per group, such as a total or an average.",
      instead: ["bar-chart"],
    },
    {
      text: "For how two measures of the same things relate.",
      instead: ["scatter-chart"],
    },
    {
      text: "For how one measure changes over time.",
      instead: ["line-chart"],
    },
  ],
  guidance: [
    {
      do: 'Use `variant="violin"` or `variant="ridgeline"` when values gather in two places, so the shape shows both humps.',
      dont: "Draw values that gather in two places as a box plot, whose box spans the gap between them as if it were full.",
      example: "shape",
    },
    {
      do: 'Keep `variant="beeswarm"` for a few dozen values per group, so each dot has its own place.',
      dont: "Draw hundreds of values per group as a beeswarm, where the dots run out of room and pile onto each other.",
      example: "beeswarm",
    },
    {
      do: "Give the groups in a natural order, such as days of the week, since the chart keeps the order it is given.",
      dont: "Leave ordered groups in the order the rows happen to come in, so readers can't follow a trend across them.",
      example: "order",
    },
  ],
  accessibility: [
    CHART_ACCESSIBILITY[0]!,
    CHART_ACCESSIBILITY[2]!,
    "Each step reads its group's count, least, quartiles, median, most and outliers, the same cells as its table row; a beeswarm's dots each read their own value.",
    "Colour carries no meaning: every group is drawn in one colour and named on the axis, in the readout and in the table.",
    CHART_TEXT_SIZE,
  ],
  content: [
    'Name the measure with `valueLabel` and the groups with `indexLabel`, such as "Minutes" and "Day".',
    "Give the unit in `valueFormat`, so the axis, the readout and the table all write it.",
    'Rename the summary columns with `summaryLabels` for readers who don\'t know "Q1", such as "Lower quartile".',
  ],
  related: [
    { slug: "bar-chart", when: "one number per group tells the story." },
    { slug: "scatter-chart", when: "each item has two measures, and how they relate matters." },
  ],
};
