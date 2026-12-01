import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { DonutChart } from "@ui-organized/react-charts";
import { CHANNELS } from "../chartData";

const meta: Meta<typeof DonutChart> = {
  title: "Components/Charts/Donut Chart",
  component: DonutChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Parts of one whole, as slices of a ring. Keep it to a few slices that differ clearly; past eight, the smallest fold into Other. To compare close values, use a bar chart.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof DonutChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Visits by channel",
    description: "Last 30 days",
    data: CHANNELS,
    index: "channel",
    value: "visits",
    indexLabel: "Channel",
    valueLabel: "Visits",
    centerValue: "10,550",
    centerLabel: "Visits",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart {...args} />
    </Card>
  ),
};

export const Default: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        label="Visits by channel"
        description="Last 30 days"
        data={CHANNELS}
        index="channel"
        value="visits"
        centerValue="10,550"
        centerLabel="Visits"
        locale="en-US"
      />
    </Card>
  ),
};

/** Ten categories: the smallest three fold into one grey Other slice, so no colour repeats. */
export const ManySlices: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        label="Visits by country"
        data={[
          { country: "United States", visits: 41 },
          { country: "India", visits: 18 },
          { country: "Germany", visits: 9 },
          { country: "United Kingdom", visits: 8 },
          { country: "Brazil", visits: 7 },
          { country: "Japan", visits: 6 },
          { country: "France", visits: 5 },
          { country: "Canada", visits: 3 },
          { country: "Spain", visits: 2 },
          { country: "Mexico", visits: 1 },
        ]}
        index="country"
        value="visits"
        locale="en-US"
      />
    </Card>
  ),
};
