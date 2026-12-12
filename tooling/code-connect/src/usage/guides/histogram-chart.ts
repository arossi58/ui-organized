import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const histogramChartUsage: UsageGuide = {
  slug: "histogram-chart",
  codeName: "HistogramChart",
  summary:
    "How one measure's values are spread: touching bars that count the values in each bin, a smoothed density curve, or an ECDF's steps rising to 100%. A `group` field splits the values into a few groups, named in the legend. The table lists every bin with what the chart reads there.",
  useWhen: [
    "Many values of one measure are summed up as a shape, such as what each order came to, to show where most fall and how far the tail runs.",
    "A few groups' spreads are compared, such as orders on the web against orders in the shop.",
    'Readers need the share of values at or below a point, such as orders of $50 or less, which `variant="ecdf"` reads directly.',
  ],
  avoid: [
    {
      text: "For a value per category, such as sales by region, where each bar is a total rather than a count of values.",
      instead: ["bar-chart"],
    },
    {
      text: "For how two measures of the same things relate.",
      instead: ["scatter-chart"],
    },
    {
      text: "For a few values, which a dot per value shows without hiding them in bins.",
      instead: ["dot-chart"],
    },
  ],
  guidance: [
    {
      do: "Keep the default bins, which follow how spread out the values are, or give `bins` a `width` readers count in, such as $20 steps.",
      dont: "Ask `bins` for so few bins that the peak and the tail fall into the same few bars, as 3 does here.",
      example: "bins",
    },
    {
      do: 'Compare the shapes of groups as overlapping density curves (`variant="density"`), each drawn from the axis up.',
      dont: "Compare their shapes as stacked bars, where only the lowest group stands on the axis and each one above starts at a different height.",
      example: "variant",
    },
    {
      do: 'Use `variant="ecdf"` when readers ask what share of the values falls at or below a point, read straight off the line.',
      dont: "Make readers add up bars, then divide by them all, to find what share of orders came to less than $50.",
      example: "ecdf",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    'Say what each value is with `valueLabel`, such as "Order value", and what is counted with `measureLabel`, such as "Orders".',
    'Say the period and how many values there are in the description, such as "400 orders in November".',
    "Name groups the way readers know them, such as Web and Shop, not by their field values.",
  ],
  related: [
    { slug: "bar-chart", when: "each bar is a category's total rather than a count of values." },
    { slug: "scatter-chart", when: "two measures of the same things are compared." },
  ],
};
