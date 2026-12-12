import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

export const treeChartUsage: UsageGuide = {
  slug: "tree-chart",
  codeName: "TreeChart",
  summary:
    "How things nest: each node joined to the one it belongs to, a level per column from left to right, or per row from the top as an org chart. The table lists every node, each before the ones under it, with its parent, its level and its value.",
  useWhen: [
    "Each thing belongs to one other, such as teams in departments or pages in the sections of a site.",
    "Readers need the shape: what sits under what, and how deep it goes.",
    'Reporting lines read from the top down, as an org chart with `orientation="vertical"`.',
  ],
  avoid: [
    {
      text: "For comparing how much each part holds: a tree shows what sits under what, not how big each part is.",
      instead: ["bar-chart"],
    },
    {
      text: "For amounts that move from one stage to the next.",
      instead: ["sankey-chart"],
    },
    {
      text: "For things that each link to many others, not to one parent each.",
      instead: ["network-chart"],
    },
  ],
  guidance: [
    {
      do: "Run a tree with many nodes on one level from left to right, so each node's name has a row of its own.",
      dont: "Draw it as an org chart, where a level's boxes share one row, too narrow here to hold any of their names.",
      example: "orientation",
    },
    {
      do: "Name each node in a word or two, so every name fits beside its dot.",
      dont: "Name nodes in phrases: the longest are cut short with an ellipsis, and the reader has to hover to read them.",
      example: "names",
    },
  ],
  accessibility: [
    CHART_ACCESSIBILITY[0]!,
    CHART_ACCESSIBILITY[2]!,
    "Nothing rests on colour: every node is the same colour, named on the plot where its name fits, and always in the readout and the table.",
    CHART_TEXT_SIZE,
  ],
  content: [
    'Name each node as readers know it, short enough to fit beside its dot or in its box, such as "Design".',
    'Say what the nesting means in the description, such as "Each team and the team it reports to".',
    'Name the parent and level columns in readers\' words with `parentLabel` and `levelLabel`, such as "Reports to".',
  ],
  related: [
    { slug: "sankey-chart", when: "amounts flow from one stage to the next." },
    { slug: "network-chart", when: "things link to many others, not to one parent each." },
  ],
};
