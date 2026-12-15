import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { AreaChart } from "@ui-organized/react-charts";
import {
  DAILY,
  REVENUE,
  REVENUE_SERIES,
  PALETTE_ARG,
  TEXT_SIZE_ARG,
  TRAFFIC,
  TRAFFIC_SERIES,
  USD,
} from "../chartData";

const meta: Meta<typeof AreaChart> = {
  title: "Components/Charts/Area Chart",
  component: AreaChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "A line chart with a shaded area under each line, for volumes over time.",
      },
    },
  },
  argTypes: {
    textSize: TEXT_SIZE_ARG,
    palette: PALETTE_ARG,
    curve: { control: "inline-radio", options: ["monotone", "linear", "step"] },
    layout: { control: "inline-radio", options: ["overlap", "stacked", "expanded", "stream"] },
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
    layout: "overlap",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart {...args} />
    </Card>
  ),
};

export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        textSize={textSize}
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
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        textSize={textSize}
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

/** Stacked areas are solid bands, one on another, so the top edge is the total. */
export const Stacked: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        textSize={textSize}
        label="Visits by source"
        data={TRAFFIC}
        index="month"
        series={TRAFFIC_SERIES}
        layout="stacked"
        locale="en-US"
      />
    </Card>
  ),
};

/** Expanded areas stack each month to 100%, for how the mix changes. */
export const Expanded: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        textSize={textSize}
        label="Share of visits by source"
        data={TRAFFIC}
        index="month"
        series={TRAFFIC_SERIES}
        layout="expanded"
        locale="en-US"
      />
    </Card>
  ),
};

/** A stream graph: stacked bands around a moving centre line, with no value axis; the readout has the numbers. */
export const Stream: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        textSize={textSize}
        label="Visits by source"
        data={TRAFFIC}
        index="month"
        series={TRAFFIC_SERIES}
        layout="stream"
        locale="en-US"
      />
    </Card>
  ),
};

/** `palette="brand"`: four stacked bands in four shades of the brand. */
export const BrandPalette: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <AreaChart
        textSize={textSize}
        palette="brand"
        label="Visits by source"
        data={TRAFFIC}
        index="month"
        series={TRAFFIC_SERIES}
        layout="stacked"
        locale="en-US"
      />
    </Card>
  ),
};
