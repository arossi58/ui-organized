import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const gaugeChartUsage: UsageGuide = {
  slug: "gauge-chart",
  codeName: "GaugeChart",
  summary:
    "A value against its maximum, drawn as a ring filling its track. An arc reads one value on a dial with the figure in the middle, and rings stack up to four goals, each filling toward its own target. Hovering a ring, or its bare track, reads its value, its maximum and its share.",
  useWhen: [
    "One figure is read against a known target or limit, such as revenue against a monthly goal or storage against its quota.",
    "A few goals each have a target of their own, such as orders packed, tickets closed and reviews answered today, as concentric rings.",
    "How close each value is to done matters more than how the values compare with each other.",
  ],
  avoid: [
    {
      text: "For a value with no natural maximum, such as a count of orders, where the ring has nothing to fill toward.",
      instead: ["stat"],
    },
    {
      text: "For comparing items on one measure, which bars from a common baseline show more exactly than rings of different lengths.",
      instead: ["bar-chart"],
    },
    {
      text: "For parts of a whole, where the rings would each be measured against the total.",
      instead: ["donut-chart"],
    },
  ],
  guidance: [
    {
      do: "Give every ring a real target with `max`, such as a monthly goal or a quota.",
      dont: "Leave out the maximum for a count, where the ring fills at the default of 100 and stays full whatever the count.",
      example: "target",
    },
    {
      do: 'Stack up to four rings with `shape="ring"`, each a goal of its own.',
      dont: "Stack six or more, where every ring thins and the innermost runs half the length of the outermost, so their shares can't be compared by eye.",
      example: "rings",
    },
    {
      do: "Use one gauge per goal, and a bar chart to compare items.",
      dont: "Compare items on one measure as rings, where an outer ring's arc runs longer than an inner one's at the same share.",
      example: "compare",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    "Name each ring as the goal readers know, such as Orders packed.",
    'Say what the maximum is in the description, such as "Against a $240K target".',
    "Name the value and the maximum with `valueLabel` and `maxLabel`, such as Done and Target, so the readout and the table say what they are.",
  ],
  related: [
    { slug: "stat", when: "a single figure needs no target to be read against." },
    { slug: "progress", when: "a task's completion is shown inline, without a chart's frame." },
    { slug: "bar-chart", when: "several items are compared on one measure." },
  ],
};
