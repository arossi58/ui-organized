import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { WaterfallChart } from "@ui-organized/react-charts";
import { CASH, INCOME, TEXT_SIZE_ARG, USD } from "../chartData";

const meta: Meta<typeof WaterfallChart> = {
  title: "Components/Charts/Waterfall Chart",
  component: WaterfallChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How a starting value becomes a final one, one change at a time.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof WaterfallChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Operating profit",
    description: "Last quarter, thousands of US dollars",
    data: INCOME,
    index: "line",
    indexLabel: "Line",
    value: "amount",
    total: "subtotal",
    valueFormat: USD,
    orientation: "vertical",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <WaterfallChart {...args} />
    </Card>
  ),
};

/** An income statement: revenue, then each cost against it, with the gross and operating profit standing on 0 as subtotals. */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <WaterfallChart
        textSize={textSize}
        label="Operating profit"
        description="Last quarter, thousands of US dollars"
        data={INCOME}
        index="line"
        indexLabel="Line"
        value="amount"
        total="subtotal"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** `orientation="horizontal"`: steps listed down the plot. The opening balance is a total with a value of its own, which the changes start from; the line marks the balance the business keeps in hand. */
export const Horizontal: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <WaterfallChart
        textSize={textSize}
        label="Cash in March"
        description="Thousands of US dollars"
        data={CASH}
        index="item"
        indexLabel="Item"
        value="amount"
        total="balance"
        totalLabel="Balance"
        valueLabel="Change"
        orientation="horizontal"
        references={[{ label: "Minimum balance", value: 1_000 }]}
        valueFormat={USD}
        locale="en-US"
        height={320}
      />
    </Card>
  ),
};
