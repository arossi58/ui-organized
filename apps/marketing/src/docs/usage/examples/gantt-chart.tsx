import { GanttChart } from "@ui-organized/react-charts";
import { PLAN_TODAY, PROJECT_PLAN } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const today = [{ label: "Today", value: PLAN_TODAY }];

export const ganttChartExamples: UsageExampleSet = {
  order: {
    layout: "padded",
    Do: () => (
      <GanttChart
        label="Project plan"
        data={PROJECT_PLAN}
        index="task"
        start="start"
        end="end"
        locale="en-US"
      />
    ),
    // Out of order: the plan zigzags instead of stepping down to the launch.
    Dont: () => (
      <GanttChart
        label="Project plan"
        data={[
          PROJECT_PLAN[2]!,
          PROJECT_PLAN[4]!,
          PROJECT_PLAN[0]!,
          PROJECT_PLAN[3]!,
          PROJECT_PLAN[1]!,
        ]}
        index="task"
        start="start"
        end="end"
        locale="en-US"
      />
    ),
  },

  groups: {
    layout: "padded",
    Do: () => (
      <GanttChart
        label="Project plan by team"
        data={PROJECT_PLAN}
        index="task"
        start="start"
        end="end"
        group="team"
        locale="en-US"
      />
    ),
    // A group per task: five colours, and a legend that repeats the axis.
    Dont: () => (
      <GanttChart
        label="Project plan by team"
        data={PROJECT_PLAN}
        index="task"
        start="start"
        end="end"
        group="task"
        locale="en-US"
      />
    ),
  },

  today: {
    layout: "padded",
    Do: () => (
      <GanttChart
        label="Project plan"
        data={PROJECT_PLAN}
        index="task"
        start="start"
        end="end"
        references={today}
        locale="en-US"
      />
    ),
    // Today as a task: a row of its own, read and stepped through as if it were work.
    Dont: () => (
      <GanttChart
        label="Project plan"
        data={[...PROJECT_PLAN, { task: "Today", start: PLAN_TODAY, end: PLAN_TODAY }]}
        index="task"
        start="start"
        end="end"
        locale="en-US"
      />
    ),
  },
};
