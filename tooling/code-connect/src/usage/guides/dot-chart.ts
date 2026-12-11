import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const dotChartUsage: UsageGuide = {
  slug: "dot-chart",
  codeName: "DotChart",
  summary:
    "Values compared across categories, a dot for each, in a row per category. A dot plot reads values by position, so its axis need not start at zero; a lollipop puts each dot on a stem from zero; a dumbbell joins a row's dots to show the gap between them.",
  useWhen: [
    "Two or three values are compared in each category, such as last year and this, and the difference matters.",
    "Many categories are compared by one value, where a lollipop is lighter than a bar for each.",
    "Values sit far from zero and close together, where a dot plot's axis can start near them and bars could not.",
  ],
  avoid: [
    {
      text: "For amounts read as a whole from zero, such as totals, which bars show by their length.",
      instead: ["bar-chart"],
    },
    {
      text: "For one measure over time, where a line joins the values in order.",
      instead: ["line-chart"],
    },
    {
      text: "For how two measures of the same things relate, which a scatter plots one against the other.",
      instead: ["scatter-chart"],
    },
  ],
  guidance: [
    {
      do: "Use a dumbbell (`variant=\"dumbbell\"`) for a before and after in each row, so the bar between the dots shows the change.",
      dont: "Show a before and after as two dots far apart in a plain dot plot, where the reader has to pair them by eye.",
      example: "dumbbell",
    },
    {
      do: "Use a lollipop (`variant=\"lollipop\"`) for one value across many rows, sorted so the longest stems come first.",
      dont: "Use a lollipop for values that do not start from zero, where the stem's length means nothing.",
      example: "lollipop",
    },
    {
      do: "Keep rows horizontal, the default, so long category names read on one line.",
      dont: "Turn rows upright when the names are long, which wraps or cuts them short.",
      example: "orientation",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Name each series in the words readers use, such as \"Last year\" and \"This year\", and keep them in time order.",
    "Order rows by the value that matters, or by a natural order such as size, not alphabetically by default.",
  ],
  related: [
    { slug: "bar-chart", when: "amounts are read as a whole, from zero." },
    { slug: "scatter-chart", when: "two measures of the same things are compared." },
  ],
};
