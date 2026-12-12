import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const mapChartUsage: UsageGuide = {
  slug: "map-chart",
  codeName: "MapChart",
  summary:
    "Values across places: each area filled by its value (a choropleth), a bubble sized by it at each place, a great-circle route between two places, or an arrow at each place for a direction and a strength. A flat map or a globe the reader turns. Hovering reads the area, bubble, route or arrow, and the table lists every row.",
  useWhen: [
    "Where something happens matters as much as how much, such as a rate by country or by state.",
    "Counts at places, such as teams in each city, are read as bubbles on the land around them.",
    "Something moves between places, such as data copied between regions, and the routes are the story.",
    "Each place has a direction and a strength, such as wind or currents.",
  ],
  avoid: [
    {
      text: "To rank places by value, where position on a shared axis reads more exactly than colour.",
      instead: ["bar-chart"],
    },
    {
      text: "For how one place's value changes over time.",
      instead: ["line-chart"],
    },
  ],
  guidance: [
    {
      do: "Fill areas with a rate or a share, such as conversion by country, so each area's colour is fair to its size.",
      dont: "Fill areas with a raw count, where the biggest countries look busiest for their size alone.",
      example: "rates",
    },
    {
      do: 'Show counts at places as bubbles, with `variant="bubble"`, so a bubble\'s area is the count.',
      dont: "Colour a whole country by a count that belongs to its cities.",
      example: "bubbles",
    },
    {
      do: "Keep to the few routes that matter, so each arc can be followed from one end to the other.",
      dont: "Draw every route at once, where the arcs pile into a tangle no one can follow.",
      example: "routes",
    },
  ],
  accessibility: [
    ...CHART_ACCESSIBILITY.filter((line) => !line.startsWith("Each legend entry")),
    "A globe turns to face each step the keyboard takes, so no value stays hidden on its far side; Shift and an arrow key turn it 15° without stepping.",
  ],
  content: [
    'Say what is measured and when in the label and the description, such as "Trial conversion by country, last 12 months".',
    'Name the value with `valueLabel`, such as "Conversion", and write it with `valueFormat`, such as a percentage.',
    'Match rows to shapes by name with `match="name"` when the data names places rather than codes.',
  ],
  related: [
    { slug: "bar-chart", when: "readers compare or rank the places' values." },
    {
      slug: "scatter-chart",
      when: "the places are better read by two values than by where they are.",
    },
  ],
};
