import type { UsageGuide } from "../types.js";
import { CHART_ACCESSIBILITY, CHART_TEXT_SIZE } from "./line-chart.js";

const [NAMED, LEGEND, KEYBOARD] = CHART_ACCESSIBILITY;

export const ganttChartUsage: UsageGuide = {
  slug: "gantt-chart",
  codeName: "GanttChart",
  summary:
    "Tasks as bars across time, a row each, from when each starts to when it ends. A `group` colours tasks by team or phase, a task that ends as it starts is a milestone, and references mark times such as today. The plot grows with the tasks, and the table lists each one's start, end and duration.",
  useWhen: [
    "Readers plan or track work over time: what happens when, what overlaps, and what comes next.",
    "Tasks have a start and an end, and how they line up matters more than any one date.",
    "A few teams or phases share one plan, and each should read as its own colour.",
  ],
  avoid: [
    {
      text: "For a sequence of steps with no dates, where the order is the story.",
      instead: ["steps"],
    },
    {
      text: "For how a quantity changes over time.",
      instead: ["line-chart", "bar-chart"],
    },
    {
      text: "For many tasks that readers sort, filter or edit, where a table serves better.",
      instead: ["data-table"],
    },
  ],
  guidance: [
    {
      do: "Order tasks by when they start, so the plan steps down towards its end.",
      dont: "Leave tasks in an arbitrary order, so the bars zigzag and the sequence is lost.",
      example: "order",
    },
    {
      do: "Group tasks by a few teams or phases, so each colour stands for something readers can name.",
      dont: "Group by the task itself, which gives every bar its own colour and a legend that repeats the axis.",
      example: "groups",
    },
    {
      do: 'Mark today, or a deadline, with a reference: a line across the plot, labelled "Today".',
      dont: "Add a task for it, which takes a row and a step as if it were work.",
      example: "today",
    },
  ],
  accessibility: [
    NAMED!,
    LEGEND!,
    KEYBOARD!,
    "Colour never carries meaning alone: every task is named on its row, and the readout and the table give its group, its start, its end and how long it lasts.",
    CHART_TEXT_SIZE,
  ],
  content: [
    'Name tasks with short nouns readers know, such as "Design review", so they fit beside their rows.',
    'Say what the plan covers and when it was last updated in the label or the description, such as "Spring release, as of 6 April".',
  ],
  related: [
    { slug: "steps", when: "the order of the steps matters and their dates do not." },
    { slug: "data-table", when: "readers need to sort, filter or edit the tasks." },
    { slug: "bar-chart", when: "each task's length is the story, not when it happens." },
  ],
};
