import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { LineChart } from "@ui-organized/react-charts";
import { DAILY, REVENUE, REVENUE_SERIES, USD } from "../chartData";

const meta: Meta<typeof LineChart> = {
  title: "Components/Charts/Line Chart",
  component: LineChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Lines that show how values change over time.",
      },
    },
  },
  argTypes: {
    curve: { control: "inline-radio", options: ["monotone", "linear", "step"] },
    legend: { control: "inline-radio", options: ["auto", true, false] },
    view: { control: "inline-radio", options: ["chart", "table"] },
  },
};

export default meta;
type Story = StoryObj<typeof LineChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Revenue by month",
    description: "2026, in US dollars",
    data: REVENUE,
    index: "month",
    indexLabel: "Month",
    series: REVENUE_SERIES,
    valueFormat: USD,
    locale: "en-US",
    curve: "monotone",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart {...args} />
    </Card>
  ),
};

export const Default: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        indexLabel="Month"
        series={REVENUE_SERIES}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** One series needs no legend: the label already names it. Dates on the index get a time axis. */
export const SingleSeries: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Daily visits"
        description="November 2026"
        data={DAILY}
        index="day"
        indexLabel="Day"
        indexFormat={{ month: "short", day: "numeric", timeZone: "UTC" }}
        series={[{ key: "visits", label: "Visits" }]}
        locale="en-US"
      />
    </Card>
  ),
};

/** A target line and a band to read the data against, each named on the plot and listed under the table. */
export const References: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Subscription revenue by month"
        description="2026, in US dollars"
        data={REVENUE}
        index="month"
        indexLabel="Month"
        series={[REVENUE_SERIES[0]!]}
        references={[
          { label: "Target", value: 32_000 },
          { label: "Summer promotion", axis: "index", from: "Jun", to: "Aug" },
        ]}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** A hidden series leaves the legend struck through; the others keep their colours. */
export const HiddenSeries: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES}
        defaultHiddenSeries={["services"]}
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** The same data as a table, in the plot's place. It is always in the page for screen readers. */
export const TableView: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Revenue by month"
        data={REVENUE.slice(0, 6)}
        index="month"
        indexLabel="Month"
        series={REVENUE_SERIES}
        defaultView="table"
        valueFormat={USD}
        locale="en-US"
      />
    </Card>
  ),
};

/** Reloading keeps the chart already drawn, dimmed, so nothing jumps while new data arrives. */
export const Loading: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart
        label="Revenue by month"
        data={REVENUE}
        index="month"
        series={REVENUE_SERIES}
        loading
      />
    </Card>
  ),
};

/** A first load, with nothing to draw yet, shows a skeleton at the plot's height. */
export const FirstLoad: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart label="Revenue by month" data={[]} index="month" series={REVENUE_SERIES} loading />
    </Card>
  ),
};

export const Empty: Story = {
  render: () => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <LineChart label="Revenue by month" data={[]} index="month" series={REVENUE_SERIES} />
    </Card>
  ),
};
