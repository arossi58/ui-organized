import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { TreemapChart } from "@ui-organized/react-charts";
import { MARKETS, SPEND, TEXT_SIZE_ARG, USD } from "../chartData";

const meta: Meta<typeof TreemapChart> = {
  title: "Components/Charts/Treemap Chart",
  component: TreemapChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Parts of a whole, and the parts of those, as tiles sized by value.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof TreemapChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Spend by team",
    description: "This year, by department",
    data: SPEND,
    index: "team",
    indexLabel: "Team",
    parentLabel: "Department",
    value: "spend",
    valueLabel: "Spend",
    valueFormat: USD,
    labels: true,
    nested: false,
    height: 320,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <TreemapChart {...args} />
    </Card>
  ),
};

/** A year's spend: each team a tile, in its department's colour, its area its spend. */
export const Treemap: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <TreemapChart
        textSize={textSize}
        label="Spend by team"
        description="This year, by department"
        data={SPEND}
        index="team"
        indexLabel="Team"
        parentLabel="Department"
        value="spend"
        valueLabel="Spend"
        valueFormat={USD}
        height={320}
        locale="en-US"
      />
    </Card>
  ),
};

/** `nested`: each parent's name on a strip above its tiles, for a hierarchy more than two levels deep. */
export const Nested: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <TreemapChart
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
        nested
        height={400}
        locale="en-US"
      />
    </Card>
  ),
};
