import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { SunburstChart } from "@ui-organized/react-charts";
import { MARKETS, TEXT_SIZE_ARG, USD } from "../chartData";

const meta: Meta<typeof SunburstChart> = {
  title: "Components/Charts/Sunburst Chart",
  component: SunburstChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Parts of a whole, and the parts of those, as rings of arcs sized by value.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof SunburstChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Revenue by market",
    description: "This year, by region, country and city",
    data: MARKETS,
    index: "market",
    indexLabel: "Market",
    parentLabel: "Within",
    value: "revenue",
    valueLabel: "Revenue",
    valueFormat: USD,
    labels: true,
    height: 360,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <SunburstChart {...args} />
    </Card>
  ),
};

/** A year's revenue: regions innermost, then countries, then cities, each in its region's colour. */
export const Sunburst: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <SunburstChart
        textSize={textSize}
        label="Revenue by market"
        description="This year, by region, country and city"
        data={MARKETS}
        index="market"
        indexLabel="Market"
        parentLabel="Within"
        value="revenue"
        valueLabel="Revenue"
        valueFormat={USD}
        height={360}
        locale="en-US"
      />
    </Card>
  ),
};
