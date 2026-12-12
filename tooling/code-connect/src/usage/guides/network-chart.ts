import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

export const networkChartUsage: UsageGuide = {
  slug: "network-chart",
  codeName: "NetworkChart",
  summary:
    "Who or what links to whom: a dot per node, coloured by its group, and a line per link, wider for a bigger value. The table lists each node with its group, how many links it has and the nodes at their other ends.",
  useWhen: [
    "Things link to each other freely, such as people who review each other's work or pages that link to one another.",
    "Readers need to see the clusters, the nodes that bridge them, and the ones on their own.",
    "A group, such as each person's team, says something about where each node sits.",
  ],
  avoid: [
    {
      text: "For things that each belong to one other, such as teams and the team each reports to.",
      instead: ["tree-chart"],
    },
    {
      text: "For amounts that move from one stage to the next.",
      instead: ["sankey-chart"],
    },
    {
      text: "For ranking nodes by how many links each has: the layout puts the best linked near the middle, never in order.",
      instead: ["bar-chart"],
    },
  ],
  guidance: [
    {
      do: "Colour the nodes by a group that explains the clusters, such as each person's team.",
      dont: "Leave out `group` when it matters: every node is one colour, and the clusters say nothing about who is in them.",
      example: "groups",
    },
    {
      do: "Keep a network to a few dozen nodes, so most of them are named on the plot.",
      dont: "Draw a hundred nodes, where they crowd together and few have room for a name.",
      example: "size",
    },
  ],
  accessibility: [
    CHART_ACCESSIBILITY[0]!,
    CHART_ACCESSIBILITY[1]!,
    CHART_ACCESSIBILITY[2]!,
    "Colour never carries meaning alone: each node's group is in the legend, the readout and the table, and its name is on the plot where it fits.",
    CHART_TEXT_SIZE,
  ],
  content: [
    "Name each node in a word or two, as readers know it, so more names fit on the plot.",
    'Say what a link means in the description, such as "Each person joined to everyone whose work they reviewed".',
    'Name the group and the value in readers\' words with `groupLabel` and `valueLabel`, such as "Team" and "Reviews".',
  ],
  related: [
    { slug: "tree-chart", when: "each thing belongs to exactly one other." },
    { slug: "sankey-chart", when: "amounts flow from one stage to the next." },
  ],
};
