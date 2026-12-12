import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

const [NAMED, LEGEND, KEYBOARD] = CHART_ACCESSIBILITY;

export const waffleChartUsage: UsageGuide = {
  slug: "waffle-chart",
  codeName: "WaffleChart",
  summary:
    "Parts of one whole as a grid of 100 squares, each a hundredth of it, coloured by the part it counts. Shares are rounded to whole squares so they always add up to 100, a `total` leaves the squares past one share unfilled, and the table lists each part with its value and share.",
  useWhen: [
    "Readers should grasp shares as counts they can see, such as 3 in every 10 members.",
    "One share against its whole is the story, such as 75% of members renewed: `total` leaves the rest unfilled.",
    "A few parts of one total, where the share matters more than the exact amounts.",
  ],
  avoid: [
    {
      text: "For parts that differ by less than a square, which rounding to whole squares hides.",
      instead: ["bar-chart"],
    },
    {
      text: "For the same parts compared across periods.",
      instead: ["bar-chart"],
    },
    {
      text: "For a single share with no grid needed, where the number alone says it.",
      instead: ["stat"],
    },
  ],
  guidance: [
    {
      do: "Keep to a few parts, so each has a block of squares readers can see.",
      dont: "Split the grid among many parts, until the small ones are a square or two scattered at the end.",
      example: "parts",
    },
    {
      do: "Give `total` when one share of a known whole is the story, so the squares past it are left unfilled.",
      dont: "Add a made-up part for the rest, which takes a colour and a legend entry as if it were a part.",
      example: "total",
    },
    {
      do: "Order the data from the largest part to the smallest, so the grid fills from the biggest block.",
      dont: "Leave the parts in an arbitrary order, so readers hunt for the largest.",
      example: "order",
    },
  ],
  accessibility: [
    NAMED!,
    LEGEND!,
    KEYBOARD!,
    "Colour never carries meaning alone: every part is named in the legend, the readout and the table, which give its exact share where the squares round it.",
    CHART_TEXT_SIZE,
  ],
  content: [
    'Name parts the way readers know them, and say what is counted with `valueLabel`, such as "Members".',
    'Say what the whole is in the label or the description, such as "Of 2,310 memberships due for renewal".',
  ],
  related: [
    { slug: "donut-chart", when: "shares of one whole read as angles in a ring instead." },
    { slug: "bar-chart", when: "the parts are close in size, or compared across periods." },
    { slug: "stat", when: "one share is the whole story, and a number says it." },
  ],
};
