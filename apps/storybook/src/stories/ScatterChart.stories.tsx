import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { ScatterChart } from "@ui-organized/react-charts";
import { CAMPAIGNS, USD } from "../chartData";

const meta: Meta<typeof ScatterChart> = {
  title: "Components/Charts/Scatter Chart",
  component: ScatterChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How two measures relate, a point for each row.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof ScatterChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Campaign spend and revenue",
    description: "Last quarter, by channel",
    data: CAMPAIGNS,
    x: "spend",
    y: "revenue",
    group: "channel",
    index: "campaign",
    xLabel: "Ad spend",
    yLabel: "Revenue",
    groupLabel: "Channel",
    indexLabel: "Campaign",
    xFormat: USD,
    valueFormat: USD,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <ScatterChart {...args} />
    </Card>
  ),
};

/** A point per campaign, coloured by channel: spend and revenue rise together, and email earns the most for the least. */
export const Default: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <ScatterChart
        label="Campaign spend and revenue"
        description="Last quarter, by channel"
        data={CAMPAIGNS}
        x="spend"
        y="revenue"
        group="channel"
        index="campaign"
        xLabel="Ad spend"
        yLabel="Revenue"
        groupLabel="Channel"
        indexLabel="Campaign"
        xFormat={USD}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** `size`: a bubble chart, each campaign's orders as its bubble's area. The largest are drawn first, under the rest. */
export const Bubble: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <ScatterChart
        label="Campaign spend, revenue and orders"
        description="Last quarter. Each bubble's size is its orders."
        data={CAMPAIGNS}
        x="spend"
        y="revenue"
        size="orders"
        group="channel"
        index="campaign"
        xLabel="Ad spend"
        yLabel="Revenue"
        sizeLabel="Orders"
        groupLabel="Channel"
        indexLabel="Campaign"
        xFormat={USD}
        valueFormat={USD}
        height={280}
        locale="en-US"
      />
    </Card>
  ),
};
