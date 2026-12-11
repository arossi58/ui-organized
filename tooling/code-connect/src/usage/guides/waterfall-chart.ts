import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const waterfallChartUsage: UsageGuide = {
  slug: "waterfall-chart",
  codeName: "WaterfallChart",
  summary:
    "How a starting value becomes a final one, one change at a time: each change is a bar from where the running total stood to where it leaves it, and totals stand on 0. The legend keys increases, decreases and totals, and the table lists every step's change and the total after it.",
  useWhen: [
    "A result is explained by the changes that make it up, such as revenue down to operating profit.",
    "A balance moves from an opening figure to a closing one through what came in and what went out.",
    "Readers need each change and where it leaves the running total, not only the end result.",
  ],
  avoid: [
    {
      text: "For values that each stand alone rather than adding to the one before, such as sales by month.",
      instead: ["bar-chart", "line-chart"],
    },
    {
      text: "For the parts of one whole, with no order between them.",
      instead: ["donut-chart"],
    },
  ],
  guidance: [
    {
      do: "Mark subtotals and the result with `total`, so the running total stands on 0 where readers check it.",
      dont: "Leave the totals out, so readers add up the changes in their head to find where they ended.",
      example: "totals",
    },
    {
      do: "Keep the steps in the order they happen, or the statement's own order, revenue first.",
      dont: "Sort the steps by size, which sends the running total through levels it never reached.",
      example: "order",
    },
    {
      do: "Start a period from its opening balance, a total with a value of its own, so the changes start where it began.",
      dont: "Enter the opening balance as an increase, which colours it as a gain and keys it with the changes.",
      example: "opening-balance",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    'Name each step as readers know it, such as "Cost of goods", and keep long names for `orientation="horizontal"`, which lists them down the plot.',
    'Name the kinds in readers\' words with `increaseLabel`, `decreaseLabel` and `totalLabel`, such as "Balance" for cash.',
    'Say the units in the description, such as "Thousands of US dollars".',
  ],
  related: [
    { slug: "bar-chart", when: "each value stands alone rather than adding to the one before." },
    { slug: "donut-chart", when: "the parts make up one whole, with no order between them." },
  ],
};
