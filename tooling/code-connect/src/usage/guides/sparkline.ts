import type { UsageGuide } from "../types.js";

export const sparklineUsage: UsageGuide = {
  slug: "sparkline",
  codeName: "Sparkline",
  summary:
    "A small trend with no axes or legend, as a line, a line over a wash or a column per value, made to sit beside a number, such as in a stat. Its accessible name describes the trend, so a screen reader hears where it went.",
  useWhen: [
    "A number on a dashboard needs the trend behind it.",
    "Many small trends sit side by side, such as in a list of metrics.",
    'Counts in separate periods, such as orders a day, which read as columns with `variant="bar"`.',
  ],
  avoid: [
    {
      text: "For a trend the reader must read values from, which needs axes, a legend and a table.",
      instead: ["line-chart"],
    },
    {
      text: "For two or three points, which a stat's change already describes without a line.",
      instead: ["stat"],
    },
  ],
  guidance: [
    {
      do: "Pair a sparkline with the number it explains.",
      dont: "Show a sparkline on its own, where the reader has no value to read it against.",
      example: "with-stat",
    },
    {
      do: "Label it with the measure and the period, such as visits in the last 30 days.",
      dont: "Label it with the measure alone, so the trend has no timescale.",
      example: "label",
    },
    {
      do: "Give the brand colour to the one sparkline that stands for the headline number.",
      dont: "Give every sparkline in a row the brand colour, so none of them stands out.",
      example: "brand",
    },
    {
      do: "Draw counts in separate periods, such as orders a day, as a column per period.",
      dont: "Join separate daily counts with a line, which suggests there were values between the days.",
      example: "bar",
    },
  ],
  accessibility: [
    "It is announced as an image, named by its label and a sentence such as rising from 1,200 to 1,480 over 30 points.",
    "Pass trendLabel to replace that sentence when a plainer summary fits the data better.",
  ],
  content: ["Keep the label short; the number beside it carries the detail."],
  related: [
    { slug: "stat", when: "the trend belongs to one headline number." },
    { slug: "line-chart", when: "the reader needs to read values from the trend." },
  ],
};
