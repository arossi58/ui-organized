import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { BarChart } from "@ui-organized/react-charts";
import { PROFIT, REGIONS, REVENUE, REVENUE_SERIES, USD } from "../chartData";

const meta: Meta<typeof BarChart> = {
  title: "Components/Charts/Bar Chart",
  component: BarChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Amounts compared across categories or periods. Bars are at most 24px thick, rounded only at the data end, and separated by a gap of surface rather than a border. Hover a bar to read it.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["grouped", "stacked"] },
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
  },
};

export default meta;
type Story = StoryObj<typeof BarChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Revenue by quarter",
    description: "Millions of US dollars",
    data: REGIONS,
    index: "region",
    indexLabel: "Region",
    series: [
      { key: "q3", label: "Q3" },
      { key: "q4", label: "Q4" },
    ],
    layout: "grouped",
    orientation: "vertical",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart {...args} />
    </Card>
  ),
};

export const Grouped: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        label="Revenue by region"
        description="Millions of US dollars"
        data={REGIONS}
        index="region"
        series={[
          { key: "q3", label: "Q3" },
          { key: "q4", label: "Q4" },
        ]}
        locale="en-US"
      />
    </Card>
  ),
};

/** Stacked bars add series into one bar; only the end of the stack is rounded. */
export const Stacked: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES.slice(0, 2)}
        layout="stacked"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** Horizontal bars, for category names too long to sit under a column. */
export const Horizontal: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        label="Q4 revenue by region"
        data={REGIONS}
        index="region"
        series={[{ key: "q4", label: "Q4" }]}
        orientation="horizontal"
        locale="en-US"
      />
    </Card>
  ),
};

/** Negative values grow down from the same baseline, rounded at their own end. */
export const Negative: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <BarChart
        label="Profit by source"
        description="Thousands of US dollars"
        data={PROFIT}
        index="month"
        series={[
          { key: "product", label: "Product" },
          { key: "ads", label: "Ads" },
        ]}
        layout="stacked"
        locale="en-US"
      />
    </Card>
  ),
};
