import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const marimekkoChartUsage: UsageGuide = {
  slug: "marimekko-chart",
  codeName: "MarimekkoChart",
  summary:
    "A whole split two ways at once: a column per group, as wide as its share of the whole, cut into a cell per series, as tall as its share of the column, so each cell's area is its share of the whole. The readout and the table give each cell's value and both shares.",
  useWhen: [
    "A total splits by two things at once, and both splits matter, such as revenue by sales channel and by product line within each.",
    "The groups differ in size, so a column's width says something a 100% stacked bar would hide.",
    "Readers compare how the mix of series changes from one group to the next, and how much each group weighs while they do.",
  ],
  avoid: [
    {
      text: "For groups of about the same size, whose columns all come out the same width.",
      instead: ["bar-chart"],
    },
    {
      text: "For parts of one whole split only one way.",
      instead: ["donut-chart", "treemap-chart"],
    },
    {
      text: "For exact comparisons between cells of close sizes, which areas make hard to judge.",
      instead: ["bar-chart"],
    },
    {
      text: "For values that don't add up, such as rates or averages.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Use it when the groups' sizes differ, so each column's width carries its share of the whole.",
      dont: "Chart groups of about the same size, which gives every column the same width: a bar chart's `expanded` layout says the same more plainly.",
      example: "widths",
    },
    {
      do: "Keep to a few groups, about three to eight, so every column is wide enough for its name.",
      dont: "Give every small group a column of its own, which leaves slivers too narrow to name or to point at.",
      example: "columns",
    },
    {
      do: "Keep to a few series, about two to five, so most cells are tall enough for their share.",
      dont: "Cut each column into many series, which leaves cells too thin to read and colours too close to tell apart.",
      example: "series",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    'Name the columns and the series as readers know them, and say what each is with `indexLabel` and `seriesLabel`, such as "Channel" and "Product line".',
    'Say what the size is with `valueLabel`, such as "Revenue", and give its unit with `valueFormat`.',
    'Say the period and both splits in the label or the description, such as "This year, by channel and product line".',
  ],
  related: [
    {
      slug: "bar-chart",
      when: "the groups are about the same size, or exact values matter more than shares.",
    },
    {
      slug: "treemap-chart",
      when: "the whole splits one way into many parts, or into levels.",
    },
    { slug: "donut-chart", when: "one whole splits into a few parts, one way." },
  ],
};
