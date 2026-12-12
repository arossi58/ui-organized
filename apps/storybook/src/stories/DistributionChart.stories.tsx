import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { DistributionChart } from "@ui-organized/react-charts";
import {
  CELSIUS,
  DAILY_HIGHS,
  DELIVERY_HOURS,
  FIRST_REPLY,
  HOURS,
  MINUTES,
  REVIEW_HOURS,
  TEXT_SIZE_ARG,
} from "../chartData";

const meta: Meta<typeof DistributionChart> = {
  title: "Components/Charts/Distribution Chart",
  component: DistributionChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How one measure's values spread within each group.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof DistributionChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Time to a first reply",
    description: "Support tickets in the last week, by the day they came in",
    data: FIRST_REPLY,
    index: "day",
    indexLabel: "Day",
    value: "minutes",
    valueLabel: "Minutes",
    valueFormat: MINUTES,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <DistributionChart {...args} />
    </Card>
  ),
};

/** A box per day: the middle half of the waits, the median across it, whiskers to the furthest within reach, and a dot for each wait past them. */
export const BoxPlot: Story = {
  name: "Box plot",
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <DistributionChart
        textSize={textSize}
        label="Time to a first reply"
        description="Support tickets in the last week, by the day they came in"
        data={FIRST_REPLY}
        index="day"
        indexLabel="Day"
        value="minutes"
        valueLabel="Minutes"
        valueFormat={MINUTES}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="violin"`: each warehouse's deliveries, same-day and next-day, as two humps a box would hide. */
export const Violin: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <DistributionChart
        textSize={textSize}
        label="Time to delivery"
        description="Last month's orders, by the warehouse they shipped from"
        data={DELIVERY_HOURS}
        index="warehouse"
        indexLabel="Warehouse"
        value="hours"
        valueLabel="Hours"
        valueFormat={HOURS}
        variant="violin"
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="ridgeline"`: a ridge per month, each in its own row, the plot growing with the months. */
export const Ridgeline: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <DistributionChart
        textSize={textSize}
        label="Daily highs through the year"
        description="Each day's high temperature, by month"
        data={DAILY_HIGHS}
        index="month"
        indexLabel="Month"
        value="high"
        valueLabel="High"
        valueFormat={CELSIUS}
        variant="ridgeline"
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="beeswarm"`: a dot per pull request, for few enough to see each one. */
export const Beeswarm: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <DistributionChart
        textSize={textSize}
        label="Time to a first review"
        description="Pull requests opened this month, by team"
        data={REVIEW_HOURS}
        index="team"
        indexLabel="Team"
        value="hours"
        valueLabel="Hours"
        valueFormat={HOURS}
        variant="beeswarm"
        locale="en-US"
      />
    </Card>
  ),
};
