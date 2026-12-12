import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { MarimekkoChart } from "@ui-organized/react-charts";
import { CHANNEL_REVENUE, PRODUCT_LINE_SERIES, TEXT_SIZE_ARG, USD } from "../chartData";

const meta: Meta<typeof MarimekkoChart> = {
  title: "Components/Charts/Marimekko Chart",
  component: MarimekkoChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Shares of a whole two ways at once, as columns whose widths vary.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof MarimekkoChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Revenue by channel",
    description: "This year, by product line",
    data: CHANNEL_REVENUE,
    index: "channel",
    indexLabel: "Channel",
    series: PRODUCT_LINE_SERIES,
    seriesLabel: "Line",
    valueLabel: "Revenue",
    valueFormat: USD,
    labels: true,
    grid: true,
    height: 320,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MarimekkoChart {...args} />
    </Card>
  ),
};

/** A year's revenue: each channel as wide as its share, each line as tall as its share of the channel. */
export const Marimekko: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <MarimekkoChart
        textSize={textSize}
        label="Revenue by channel"
        description="This year, by product line"
        data={CHANNEL_REVENUE}
        index="channel"
        indexLabel="Channel"
        series={PRODUCT_LINE_SERIES}
        seriesLabel="Line"
        valueLabel="Revenue"
        valueFormat={USD}
        height={320}
        locale="en-US"
      />
    </Card>
  ),
};
