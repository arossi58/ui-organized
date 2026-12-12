import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const treemapChartUsage: UsageGuide = {
  slug: "treemap-chart",
  codeName: "TreemapChart",
  summary:
    "Parts of a whole, and the parts of those, as tiles whose areas are their values. Every tile takes its top-level group's colour, and the readout and the table give each node's value, its share of its parent and its share of the whole.",
  useWhen: [
    "A total splits into parts that split again, such as spend by department and then by team.",
    "Many parts are seen at once, more than a donut's slices or a bar chart's rows can hold in the same space.",
    "Readers need each part's size and the group it belongs to together.",
  ],
  avoid: [
    {
      text: "For a few parts of one whole with no levels below them.",
      instead: ["donut-chart"],
    },
    {
      text: "For exact comparisons between parts of close sizes, which areas make hard to judge.",
      instead: ["bar-chart"],
    },
    {
      text: "For values that don't add up, such as rates or averages.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Group the rows under a few top-level parents, about two to six, so each group has a colour of its own.",
      dont: "Put every row at the top level, which gives each tile a colour of its own and nothing to group them by.",
      example: "branches",
    },
    {
      do: "Turn on `nested` for a hierarchy more than two levels deep, so each parent's name sits on a strip above its tiles.",
      dont: "Leave a deeper hierarchy unnested, where the middle level shows only as tiles of one colour side by side, with no name.",
      example: "nested",
    },
    {
      do: "Keep to the parts that matter, so most tiles have room for their name and value.",
      dont: "Give every small part a tile of its own, which leaves most tiles too small to name.",
      example: "parts",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    'Name each node as readers know it. Names are unique across the whole hierarchy, so qualify one that repeats, such as "Field sales".',
    'Say what the size is with `valueLabel`, such as "Spend", and give its unit with `valueFormat`.',
    'Say the period in the label or the description, such as "This year, by department".',
  ],
  related: [
    {
      slug: "sunburst-chart",
      when: "how the whole divides level by level matters more than the size of each part.",
    },
    { slug: "donut-chart", when: "one whole splits into a few parts with no levels below them." },
    { slug: "bar-chart", when: "exact comparisons between the parts matter more than the whole." },
  ],
};
