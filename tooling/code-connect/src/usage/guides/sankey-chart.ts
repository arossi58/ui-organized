import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

export const sankeyChartUsage: UsageGuide = {
  slug: "sankey-chart",
  codeName: "SankeyChart",
  summary:
    "How much flows from each thing to the next: a bar per node, as tall as what passes through it, and a band per flow, as wide as its value and tinted by where it comes from. The table lists each flow: from, to and how much.",
  useWhen: [
    "Amounts move from one set of things to another, such as visits from where they came from to the page they landed on.",
    "Readers need to see where the most goes and where it comes from, across one step or several.",
    "Each node in the middle passes on what it takes in, so its height reads as what flows through it.",
  ],
  avoid: [
    {
      text: "For stages in one line, each holding some of the one before.",
      instead: ["funnel-chart"],
    },
    {
      text: "For the parts of one total, with no second step for them to flow to.",
      instead: ["donut-chart", "bar-chart"],
    },
    {
      text: "For how amounts change over time.",
      instead: ["area-chart", "line-chart"],
    },
    {
      text: "For flows that go back and forth, such as visits between two pages: a flow back to an earlier node closes a loop, which the chart leaves out.",
    },
  ],
  guidance: [
    {
      do: "Give what stops at a node a node of its own, such as Left, so each node in the middle passes on all it takes in.",
      dont: "Leave out what stops in the middle: the node stays as tall as what came in, and the flows out of it fill only part of its bar.",
      example: "balance",
    },
    {
      do: "Keep each column to a few nodes, so every node's name has room beside its bar.",
      dont: "Split a column into many small nodes: each bar shrinks to a sliver, and the names crowd so close they are hard to tell apart.",
      example: "nodes",
    },
  ],
  accessibility: [
    CHART_ACCESSIBILITY[0]!,
    CHART_ACCESSIBILITY[2]!,
    "Colour never carries meaning alone: each node is named on the plot where its name fits, and always in the readout and the table.",
    CHART_TEXT_SIZE,
  ],
  content: [
    'Name each node the way readers know it, short enough to fit beside its bar, such as "Pricing".',
    'Say what flows with `valueLabel`, such as "Visits", and the period in the label or the description.',
    "Name the table's first two columns with `sourceLabel` and `targetLabel`, such as From and To.",
  ],
  related: [
    {
      slug: "funnel-chart",
      when: "the stages run in one line, each holding some of the one before.",
    },
    { slug: "donut-chart", when: "the amounts are parts of one total, with nowhere to flow." },
  ],
};
