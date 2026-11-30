import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { AreaChart } from "@ui-organized/react-charts";
import { DAILY, REVENUE, REVENUE_SERIES, USD } from "../chartData";

const meta: Meta<typeof AreaChart> = {
  title: "Components/Charts/Area Chart",
  component: AreaChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A line chart with a light wash under each line, for a volume over time. The washes overlap rather than stack, so each series still reads from zero.",
      },
    },
  },
  argTypes: {
    curve: { control: "inline-radio", options: ["monotone", "linear", "step"] },
  },
};

export default meta;
type Story = StoryObj<typeof AreaChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Daily visits",
    description: "November 2026",
    data: DAILY,
    index: "day",
    indexLabel: "Day",
    indexFormat: { month: "short", day: "numeric", timeZone: "UTC" },
    series: [{ key: "visits", label: "Visits" }],
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart {...args} />
    </Card>
  ),
};

export const Default: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        label="Daily visits"
        description="November 2026"
        data={DAILY}
        index="day"
        indexFormat={{ month: "short", day: "numeric", timeZone: "UTC" }}
        series={[{ key: "visits", label: "Visits" }]}
        locale="en-US"
      />
    </Card>
  ),
};

export const TwoSeries: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES.slice(0, 2)}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};
