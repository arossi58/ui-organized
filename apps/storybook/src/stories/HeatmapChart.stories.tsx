import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { HeatmapChart } from "@ui-organized/react-charts";
import {
  PALETTE_ARG,
  REGION_CHANGE,
  SIGNED_PERCENT,
  TEXT_SIZE_ARG,
  WEEK_SESSIONS,
} from "../chartData";

const meta: Meta<typeof HeatmapChart> = {
  title: "Components/Charts/Heatmap Chart",
  component: HeatmapChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "A value for each pair of two categories, as a grid of shaded cells.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG, palette: PALETTE_ARG },
};

export default meta;
type Story = StoryObj<typeof HeatmapChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Sessions by day and time",
    description: "A typical week, in two-hour slots",
    data: WEEK_SESSIONS,
    x: "slot",
    y: "day",
    yLabel: "Day",
    value: "sessions",
    valueLabel: "Sessions",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HeatmapChart {...args} />
    </Card>
  ),
};

/** Sessions by day and two-hour slot: each cell shaded by its step of the sequential scale, keyed by the scale legend. */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HeatmapChart
        textSize={textSize}
        label="Sessions by day and time"
        description="A typical week, in two-hour slots"
        data={WEEK_SESSIONS}
        x="slot"
        y="day"
        yLabel="Day"
        value="sessions"
        valueLabel="Sessions"
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `colorScale="diverging"`: signed values shaded either side of 0, with each
 * value written in its cell. A value not in yet is an empty cell.
 */
export const Diverging: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HeatmapChart
        textSize={textSize}
        label="Revenue against last year"
        description="By region, July to December"
        data={REGION_CHANGE}
        x="month"
        y="region"
        yLabel="Region"
        value="change"
        valueLabel="Change"
        colorScale="diverging"
        valueLabels
        valueFormat={SIGNED_PERCENT}
        locale="en-US"
      />
    </Card>
  ),
};

/** `palette="brand"`: the sequential scale in the brand's hue. */
export const BrandPalette: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <HeatmapChart
        textSize={textSize}
        palette="brand"
        label="Sessions by day and time"
        description="A typical week, in two-hour slots"
        data={WEEK_SESSIONS}
        x="slot"
        y="day"
        yLabel="Day"
        value="sessions"
        valueLabel="Sessions"
        locale="en-US"
      />
    </Card>
  ),
};
