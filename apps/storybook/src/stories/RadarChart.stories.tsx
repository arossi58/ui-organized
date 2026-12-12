import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { RadarChart } from "@ui-organized/react-charts";
import { RELEASE_SCORES, RELEASE_SERIES, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof RadarChart> = {
  title: "Components/Charts/Radar Chart",
  component: RadarChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Several series scored on the same measures, each a polygon over shared spokes.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof RadarChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "How users rate each release",
    description: "Average score out of 5, from 1,200 reviews",
    data: RELEASE_SCORES,
    index: "measure",
    indexLabel: "Measure",
    series: RELEASE_SERIES,
    max: 5,
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <RadarChart {...args} />
    </Card>
  ),
};

/** Two releases scored on six measures: where one polygon reaches past the other, that release scored higher. */
export const Radar: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <RadarChart
        textSize={textSize}
        label="How users rate each release"
        description="Average score out of 5, from 1,200 reviews"
        data={RELEASE_SCORES}
        index="measure"
        indexLabel="Measure"
        series={RELEASE_SERIES}
        max={5}
        locale="en-US"
      />
    </Card>
  ),
};
