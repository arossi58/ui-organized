import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { DonutChart } from "@ui-organized/react-charts";
import { CHANNELS, DEVICES, PALETTE_ARG, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof DonutChart> = {
  title: "Components/Charts/Donut Chart",
  component: DonutChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Parts of one whole, shown as slices of a ring.",
      },
    },
  },
  argTypes: {
    textSize: TEXT_SIZE_ARG,
    palette: PALETTE_ARG,
    shape: { control: "inline-radio", options: ["donut", "pie"] },
    angle: { control: "inline-radio", options: ["full", "half"] },
  },
};

export default meta;
type Story = StoryObj<typeof DonutChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Visits by channel",
    description: "Last 30 days",
    data: CHANNELS,
    index: "channel",
    value: "visits",
    indexLabel: "Channel",
    valueLabel: "Visits",
    centerValue: "10,550",
    centerLabel: "Visits",
    shape: "donut",
    angle: "full",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart {...args} />
    </Card>
  ),
};

export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        textSize={textSize}
        label="Visits by channel"
        description="Last 30 days"
        data={CHANNELS}
        index="channel"
        value="visits"
        centerValue="10,550"
        centerLabel="Visits"
        locale="en-US"
      />
    </Card>
  ),
};

/** Ten categories: the smallest three fold into one grey Other slice, so no colour repeats. */
export const ManySlices: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        textSize={textSize}
        label="Visits by country"
        data={[
          { country: "United States", visits: 41 },
          { country: "India", visits: 18 },
          { country: "Germany", visits: 9 },
          { country: "United Kingdom", visits: 8 },
          { country: "Brazil", visits: 7 },
          { country: "Japan", visits: 6 },
          { country: "France", visits: 5 },
          { country: "Canada", visits: 3 },
          { country: "Spain", visits: 2 },
          { country: "Mexico", visits: 1 },
        ]}
        index="country"
        value="visits"
        locale="en-US"
      />
    </Card>
  ),
};

/** `shape="pie"`: wedges with no hole, for a share against the whole with two or three slices. */
export const Pie: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        textSize={textSize}
        label="Sessions by device"
        description="Last 30 days"
        data={DEVICES}
        index="device"
        value="sessions"
        indexLabel="Device"
        valueLabel="Sessions"
        shape="pie"
        locale="en-US"
      />
    </Card>
  ),
};

/** `angle="half"`: the top half, flat side down, with the total above it: a ring for a wide, short space. */
export const HalfDonut: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        textSize={textSize}
        label="Visits by channel"
        description="Last 30 days"
        data={CHANNELS}
        index="channel"
        value="visits"
        centerValue="10,550"
        centerLabel="Visits"
        angle="half"
        height={200}
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `palette="brand"`: slices in four shades of the brand. A fifth slice and on
 * continue the categorical palette, and past eight the smallest fold into
 * Other, as in the categorical palette.
 */
export const BrandPalette: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        textSize={textSize}
        palette="brand"
        label="Visits by country"
        data={[
          { country: "United States", visits: 41 },
          { country: "India", visits: 18 },
          { country: "Germany", visits: 9 },
          { country: "United Kingdom", visits: 8 },
          { country: "Brazil", visits: 7 },
          { country: "Japan", visits: 6 },
        ]}
        index="country"
        value="visits"
        locale="en-US"
      />
    </Card>
  ),
};

/** `exportable`: SVG and PNG buttons that save the ring with its title and legend. */
export const Exportable: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 480 }}>
      <DonutChart
        textSize={textSize}
        exportable
        label="Visits by channel"
        description="Last 30 days"
        data={CHANNELS}
        index="channel"
        value="visits"
        indexLabel="Channel"
        valueLabel="Visits"
        locale="en-US"
      />
    </Card>
  ),
};
