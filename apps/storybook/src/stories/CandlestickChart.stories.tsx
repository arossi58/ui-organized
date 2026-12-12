import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { CandlestickChart } from "@ui-organized/react-charts";
import { PRICE, PRICES, TEXT_SIZE_ARG, WEEKLY_PRICES } from "../chartData";

const meta: Meta<typeof CandlestickChart> = {
  title: "Components/Charts/Candlestick Chart",
  component: CandlestickChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How a price moved in each period: where it opened, closed, and ranged between.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof CandlestickChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Share price",
    description: "March 2026, daily, US dollars",
    data: PRICES,
    index: "day",
    indexLabel: "Day",
    indexFormat: { month: "short", day: "numeric" },
    valueFormat: PRICE,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <CandlestickChart {...args} />
    </Card>
  ),
};

/** A month of trading days. A day that closed at or above its open is a hollow candle; one that closed below is filled. Weekends leave no gaps. */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <CandlestickChart
        textSize={textSize}
        label="Share price"
        description="March 2026, daily, US dollars"
        data={PRICES}
        index="day"
        indexLabel="Day"
        indexFormat={{ month: "short", day: "numeric" }}
        valueFormat={PRICE}
        locale="en-US"
      />
    </Card>
  ),
};

/** A year of weekly candles. The axis names every tenth week, and the line marks the price the shares were offered at. */
export const Weekly: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <CandlestickChart
        textSize={textSize}
        label="Share price, week by week"
        description="2025, US dollars"
        data={WEEKLY_PRICES}
        index="week"
        indexLabel="Week of"
        indexFormat={{ month: "short", day: "numeric" }}
        references={[{ label: "Offer price", value: 70 }]}
        valueFormat={PRICE}
        locale="en-US"
      />
    </Card>
  ),
};
