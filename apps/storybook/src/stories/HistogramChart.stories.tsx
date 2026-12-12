import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { HistogramChart } from "@ui-organized/react-charts";
import { ORDER_VALUES, TEXT_SIZE_ARG, USD } from "../chartData";

const meta: Meta<typeof HistogramChart> = {
  title: "Components/Charts/Histogram Chart",
  component: HistogramChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How one measure's values are spread, as bins, a curve or a climb to 100%.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof HistogramChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Order values in November",
    description: "Orders by what they came to, on the web and in the shop",
    data: ORDER_VALUES,
    value: "value",
    valueLabel: "Order value",
    measureLabel: "Orders",
    group: "channel",
    variant: "histogram",
    valueFormat: USD,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HistogramChart {...args} />
    </Card>
  ),
};

/** A bar per $10 of order value, touching as the spans they count do: about half the orders came to $30–$70, and a thin tail of large baskets runs past $200. */
export const Histogram: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HistogramChart
        textSize={textSize}
        label="Order values in November"
        description="400 orders, by what each came to"
        data={ORDER_VALUES}
        value="value"
        valueLabel="Order value"
        measureLabel="Orders"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="density"`: each channel's smoothed curve, overlapping, so their shapes compare whatever their sizes. */
export const Density: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HistogramChart
        textSize={textSize}
        label="Order values in November"
        description="The spread of each channel's orders"
        data={ORDER_VALUES}
        value="value"
        valueLabel="Order value"
        group="channel"
        variant="density"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** `variant="ecdf"`: the share of each channel's orders at or below each value, rising to 100%; a median is where a line crosses 50%. */
export const ECDF: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HistogramChart
        textSize={textSize}
        label="Order values in November"
        description="The share of each channel's orders at or below each value"
        data={ORDER_VALUES}
        value="value"
        valueLabel="Order value"
        group="channel"
        variant="ecdf"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};
