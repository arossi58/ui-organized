import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const sunburstChartUsage: UsageGuide = {
  slug: "sunburst-chart",
  codeName: "SunburstChart",
  summary:
    "Parts of a whole, and the parts of those, as rings of arcs whose sweeps are their values, the top level innermost. Every arc takes its top-level group's colour, and the readout and the table give each node's value, its share of its parent and its share of the whole.",
  useWhen: [
    "A total splits into parts that split again, and how it divides level by level matters, such as revenue by region, then country, then city.",
    "A hierarchy is two to four levels deep, and readers follow one branch outwards from the centre.",
    "Readers need each part's place in the hierarchy more than its exact size.",
  ],
  avoid: [
    {
      text: "For many parts at the lowest level, which the outer ring cuts into slivers.",
      instead: ["treemap-chart"],
    },
    {
      text: "For a few parts of one whole with no levels below them.",
      instead: ["donut-chart"],
    },
    {
      text: "For exact comparisons between parts of close sizes, which arcs make hard to judge.",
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
      dont: "Put every row at the top level, which gives each arc a colour of its own and makes the chart one ring, a donut.",
      example: "branches",
    },
    {
      do: "Keep to two to four levels, so every ring is deep enough to read.",
      dont: "Chart a hierarchy many levels deep, whose rings get too thin to name or to point at.",
      example: "levels",
    },
    {
      do: "Keep to the parts that matter, so most arcs have room for their name.",
      dont: "Give every small part an arc of its own, which fills the outer ring with slivers too narrow to name.",
      example: "parts",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    'Name each node as readers know it. Names are unique across the whole hierarchy, so qualify one that repeats, such as "Field sales".',
    'Say what the size is with `valueLabel`, such as "Revenue", and give its unit with `valueFormat`.',
    'Say the period and the levels in the label or the description, such as "This year, by region, country and city".',
  ],
  related: [
    {
      slug: "treemap-chart",
      when: "the lowest level has many parts, and how big each one is matters more than the levels.",
    },
    { slug: "donut-chart", when: "one whole splits into a few parts with no levels below them." },
    { slug: "bar-chart", when: "exact comparisons between the parts matter more than the whole." },
  ],
};
