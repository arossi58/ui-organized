import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { GaugeChart } from "@ui-organized/react-charts";
import { REVENUE_TARGET, TEAM_GOALS, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof GaugeChart> = {
  title: "Components/Charts/Gauge Chart",
  component: GaugeChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "A value against its maximum, as a ring filling its track.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof GaugeChart>;

const USD_COMPACT = {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
} as const;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Today's goals",
    description: "Each against its own target",
    data: TEAM_GOALS,
    index: "goal",
    value: "done",
    max: "target",
    shape: "ring",
    indexLabel: "Goal",
    valueLabel: "Done",
    maxLabel: "Target",
    locale: "en-US",
  },
  argTypes: {
    shape: { control: "inline-radio", options: ["arc", "ring"] },
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <GaugeChart {...args} />
    </Card>
  ),
};

/** One value on a dial, against its target: the track stands for the target, and the value sits in the middle. */
export const Gauge: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <GaugeChart
        textSize={textSize}
        label="November revenue"
        description="Against a $240K target"
        data={REVENUE_TARGET}
        index="measure"
        value="value"
        max="target"
        indexLabel="Measure"
        valueLabel="Revenue"
        maxLabel="Target"
        valueFormat={USD_COMPACT}
        locale="en-US"
      />
    </Card>
  ),
};

/** Three goals as concentric rings, each filling toward its own target: the legend names them, and hides one. */
export const Ring: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <GaugeChart
        textSize={textSize}
        label="Today's goals"
        description="Each against its own target"
        data={TEAM_GOALS}
        index="goal"
        value="done"
        max="target"
        shape="ring"
        indexLabel="Goal"
        valueLabel="Done"
        maxLabel="Target"
        locale="en-US"
      />
    </Card>
  ),
};
