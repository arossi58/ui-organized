import type { UsageGuide } from "../types.js";

export const metricsUsage: UsageGuide = {
  slug: "metrics",
  codeName: "Metrics",
  summary:
    "A heading over a row of numbers, each a Stat: a label, the number, and how it has moved. Set on the section or each in a card, the row goes two across as the section narrows, and one on a phone.",
  useWhen: [
    "Two to four headline numbers that back up a page's claims, such as uptime or how many people use it.",
    "A band of figures between a hero and the features, where a reader should take them in at a glance.",
    "Numbers that changed, with how much and against what.",
  ],
  avoid: [
    {
      text: "Numbers a signed-in reader checks every day, on a dashboard.",
      instead: ["stat"],
    },
    {
      text: "A trend that needs a line or bars to make sense.",
      instead: ["line-chart", "bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Keep to two to four numbers, so each one gets read.",
      dont: "Line up eight numbers, so the row reads as a table with no headings.",
      example: "count",
    },
    {
      do: "Say what each change is measured against, such as since last year.",
      dont: "Show a delta with nothing beside it, so the reader can't tell what it compares.",
      example: "context",
    },
    {
      do: "Format each value for the reader before passing it in, such as 12,400 or 4 min.",
      dont: "Pass raw numbers like 12400.5, which Metrics shows as they are.",
    },
    {
      do: "Centre a short band of headline figures with nothing under them.",
      dont: "Centre numbers that carry deltas and a line each, which then wrap unevenly under one another.",
    },
  ],
  accessibility: [
    "The numbers are a list, so a screen reader says how many there are, in the order of `items`.",
    "A delta's arrow is decoration. Stat writes the direction out for a screen reader before the delta, and `trendLabel` translates it.",
    "Colour shows whether a change is good news, and the words carry it too, so set `sentiment` where up is bad, such as a wait time.",
    "The section is named by its title, so it is a region landmark; without a title, pass `aria-label`.",
  ],
  content: [
    "Label each number in two or three words, saying what it counts.",
    "Round the numbers a reader will remember, such as 12,400 rather than 12,391.",
  ],
  related: [
    { slug: "stat", when: "one number on a dashboard or in a card of your own." },
    { slug: "feature-grid", when: "the points are things the product does rather than numbers." },
    { slug: "section", when: "the layout needs a Grid of your own." },
  ],
};
