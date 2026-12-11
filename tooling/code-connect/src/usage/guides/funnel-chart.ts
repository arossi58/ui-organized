import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY } from "./line-chart.js";

export const funnelChartUsage: UsageGuide = {
  slug: "funnel-chart",
  codeName: "FunnelChart",
  summary:
    "How many reach each stage of a process, from the first to the last: a bar per stage centred on one line, so the whole narrows as people drop out, with the share of the stage before written between each pair. The table lists each stage's value, its share of the stage before and its share of the first.",
  useWhen: [
    "People or items pass through stages in a fixed order, each holding some of the one before, such as visits to sign-ups to paid plans.",
    "Readers need to see where the most are lost, from the share that moves on between each pair of stages.",
    "A pipeline, such as hiring or sales, is read from its first stage to its last.",
  ],
  avoid: [
    {
      text: "For values that don't each hold some of the next, such as sales by region.",
      instead: ["bar-chart"],
    },
    {
      text: "For a total built up from changes that add and take away.",
      instead: ["waterfall-chart"],
    },
    {
      text: "For how one stage's count changes over time, such as weekly sign-ups.",
      instead: ["line-chart"],
    },
  ],
  guidance: [
    {
      do: "Put the stages in the order people pass through them, so each holds some of the one before.",
      dont: "Add a stage people can skip or reach another way, so it holds more than the one before and its share runs past 100%.",
      example: "order",
    },
    {
      do: "Keep the default horizontal layout for stage names longer than a word or two, so each name has its own row.",
      dont: 'Run long stage names across with `orientation="vertical"`, where the axis leaves out the names that don\'t fit.',
      example: "orientation",
    },
    {
      do: "Keep to the stages that matter, about three to six, so each share has room between its bars.",
      dont: "Chart every step of a long form, which leaves no room between the bars for the shares, or on the axis for every name.",
      example: "stages",
    },
  ],
  accessibility: CHART_ACCESSIBILITY,
  content: [
    'Name each stage as the step readers know, such as "Started a trial", short enough for one line.',
    'Say what is counted with `valueLabel`, such as "People", and what each share is with `conversionLabel` and `overallLabel`, such as "Of applicants".',
    'Say the period in the label or the description, such as "Sign-ups in November".',
  ],
  related: [
    {
      slug: "bar-chart",
      when: "the values stand alone rather than each holding some of the one before.",
    },
    { slug: "waterfall-chart", when: "a total is built up from changes that add and take away." },
  ],
};
