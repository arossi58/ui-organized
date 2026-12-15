import type { UsageGuide } from "../types.js";
import { ZOOM_CHART_ACCESSIBILITY } from "./line-chart.js";

export const barChartUsage: UsageGuide = {
  slug: "bar-chart",
  codeName: "BarChart",
  summary:
    "Amounts compared across categories or periods, as bars grown from one baseline. Group series side by side, stack them into one bar or to 100%, or split answers on a scale either side of zero. Lay bars horizontally for long names, name values at the bars' ends, and read any bar by hovering it.",
  useWhen: [
    "Amounts are compared across categories, such as regions or plans.",
    "Parts that add up to a whole are compared across a few periods.",
    "Category names are long, which horizontal bars leave room for.",
    "Shares of a whole are compared across periods, with each bar expanded to 100%.",
    "Answers on a scale, from disagree to agree, are compared across questions, with the diverging layout.",
  ],
  avoid: [
    {
      text: "For change across many periods, where a line shows the trend more clearly.",
      instead: ["line-chart"],
    },
    {
      text: "For exact values the reader will look up, which a table holds better.",
      instead: ["data-table"],
    },
    {
      text: "For a long run of bars squeezed into one view; turn on zoom so the reader can pick the stretch to compare.",
    },
  ],
  guidance: [
    {
      do: "Group bars when the reader compares series, and stack them when the total matters.",
      dont: "Stack series the reader needs to compare, since only the bottom one sits on the baseline.",
      example: "layout",
    },
    {
      do: "Turn bars horizontal when category names are long.",
      dont: "Squeeze long names under narrow columns, where they collide or hide.",
      example: "orientation",
    },
    {
      do: "Name values at the bars' ends when the exact amounts matter and the bars are few.",
      dont: "Label many thin bars, where the labels crowd and the ones that would overlap are left out.",
      example: "labels",
    },
    {
      do: "Order categories so the comparison reads, such as largest first or by time.",
      dont: "Leave categories in an arbitrary order that the reader has to scan.",
      example: "order",
    },
    {
      do: 'Choose the brand palette (`palette="brand"`) for one to four series on a branded page, such as a report cover.',
      dont: "Choose the brand palette for five or more series, where every series after the fourth leaves the brand for the categorical colours.",
      example: "palette",
    },
  ],
  accessibility: ZOOM_CHART_ACCESSIBILITY,
  content: [
    "Write the label in sentence case, without a trailing colon.",
    "Put the unit in the description, such as millions of US dollars.",
    "Keep category names short enough to read under a column.",
  ],
  related: [
    { slug: "line-chart", when: "the index is time and the trend matters." },
    { slug: "donut-chart", when: "one total splits into a few parts of clearly different sizes." },
    { slug: "data-table", when: "the reader needs exact values more than the comparison." },
  ],
};
