import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { ComposedChart } from "@ui-organized/react-charts";
import { SESSIONS, SUBSCRIPTIONS, TEXT_SIZE_ARG, USD } from "../chartData";

const meta: Meta<typeof ComposedChart> = {
  title: "Components/Charts/Composed Chart",
  component: ComposedChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Bars, lines and areas over one index, with a second axis for other units.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof ComposedChart>;

const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Sessions and conversion",
    description: "Store sessions a month, and the share that ordered",
    data: SESSIONS,
    index: "month",
    indexLabel: "Month",
    series: [
      { key: "sessions", label: "Sessions", type: "bar" },
      { key: "conversion", label: "Conversion rate", type: "line", axis: "secondary" },
    ],
    secondaryValueFormat: PERCENT,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <ComposedChart {...args} />
    </Card>
  ),
};

/**
 * Sessions as bars on the left axis, and the share that ordered as a line on
 * the right, in its own units. The right axis' ticks fall on the left axis'
 * gridlines, and the legend says which series it reads.
 */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <ComposedChart
        textSize={textSize}
        label="Sessions and conversion"
        description="Store sessions a month, and the share that ordered"
        data={SESSIONS}
        index="month"
        indexLabel="Month"
        series={[
          { key: "sessions", label: "Sessions", type: "bar" },
          { key: "conversion", label: "Conversion rate", type: "line", axis: "secondary" },
        ]}
        secondaryValueFormat={PERCENT}
        locale="en-US"
      />
    </Card>
  ),
};

/** Bars and a line on one axis, in the same units: each month's revenue and its three-month average. */
export const OneAxis: Story = {
  name: "One axis",
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <ComposedChart
        textSize={textSize}
        label="Subscription revenue"
        description="Each month, and the average of the three months to it"
        data={SUBSCRIPTIONS}
        index="month"
        indexLabel="Month"
        series={[
          { key: "subscriptions", label: "Revenue", type: "bar" },
          { key: "average", label: "Three-month average", type: "line" },
        ]}
        valueFormat={USD}
        references={[{ label: "Target", value: 30_000 }]}
        locale="en-US"
      />
    </Card>
  ),
};
