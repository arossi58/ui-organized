import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { GanttChart } from "@ui-organized/react-charts";
import { CODE_FREEZE, PLAN_TODAY, RELEASE_PLAN, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof GanttChart> = {
  title: "Components/Charts/Gantt Chart",
  component: GanttChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Tasks as bars across time, each from when it starts to when it ends.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof GanttChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Spring release plan",
    description: "Tasks from discovery to launch",
    data: RELEASE_PLAN,
    index: "task",
    indexLabel: "Task",
    start: "start",
    end: "end",
    references: [{ label: "Today", value: PLAN_TODAY }],
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <GanttChart {...args} />
    </Card>
  ),
};

/**
 * A release plan, a row per task in the data's order, with a "Today" line.
 * The two tasks that end as they start are milestones, drawn as squares.
 */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <GanttChart
        textSize={textSize}
        label="Spring release plan"
        description="Tasks from discovery to launch"
        data={RELEASE_PLAN}
        index="task"
        indexLabel="Task"
        start="start"
        end="end"
        references={[{ label: "Today", value: PLAN_TODAY }]}
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `group`: each team's tasks in its own colour, with a legend that hides a
 * team's bars and keeps their rows. A band marks the code freeze.
 */
export const Grouped: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <GanttChart
        textSize={textSize}
        label="Spring release plan by team"
        description="Who owns each task, and when the code freezes"
        data={RELEASE_PLAN}
        index="task"
        indexLabel="Task"
        start="start"
        end="end"
        group="team"
        groupLabel="Team"
        references={[
          { label: "Today", value: PLAN_TODAY },
          { label: "Code freeze", ...CODE_FREEZE },
        ]}
        locale="en-US"
      />
    </Card>
  ),
};
