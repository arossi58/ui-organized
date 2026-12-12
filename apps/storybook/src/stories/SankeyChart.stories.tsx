import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { SankeyChart } from "@ui-organized/react-charts";
import { TEXT_SIZE_ARG, VISIT_FLOWS } from "../chartData";

const meta: Meta<typeof SankeyChart> = {
  title: "Components/Charts/Sankey Chart",
  component: SankeyChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How much flows from each thing to the next.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof SankeyChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Where visits went in November",
    description:
      "Visits by where they came from, the page they landed on, and whether they signed up",
    data: VISIT_FLOWS,
    source: "from",
    target: "to",
    value: "visits",
    sourceLabel: "From",
    targetLabel: "To",
    valueLabel: "Visits",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <SankeyChart {...args} />
    </Card>
  ),
};

/** Visits from three sources, through the page each landed on, to signing up or leaving: each flow tinted by where it comes from. */
export const Sankey: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <SankeyChart
        textSize={textSize}
        label="Where visits went in November"
        description="Visits by where they came from, the page they landed on, and whether they signed up"
        data={VISIT_FLOWS}
        source="from"
        target="to"
        value="visits"
        sourceLabel="From"
        targetLabel="To"
        valueLabel="Visits"
        height={280}
        locale="en-US"
      />
    </Card>
  ),
};
