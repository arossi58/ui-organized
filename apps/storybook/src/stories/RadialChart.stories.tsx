import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { RadialChart } from "@ui-organized/react-charts";
import { TEXT_SIZE_ARG, TICKETS_BY_HOUR, TICKET_DAYS } from "../chartData";

const meta: Meta<typeof RadialChart> = {
  title: "Components/Charts/Radial Chart",
  component: RadialChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Values round a clock face, a spoke per row, clockwise from the top.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof RadialChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Support tickets by hour",
    description: "Average tickets opened in each hour",
    data: TICKETS_BY_HOUR,
    index: "hour",
    indexLabel: "Hour",
    series: TICKET_DAYS,
    variant: "bar",
    locale: "en-US",
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["bar", "line", "area"] },
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <RadialChart {...args} />
    </Card>
  ),
};

/** A day's tickets, hour by hour round the clock: weekdays peak mid-morning, weekends spread into the evening. */
export const Radial: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <RadialChart
        textSize={textSize}
        label="Support tickets by hour"
        description="Average tickets opened in each hour"
        data={TICKETS_BY_HOUR}
        index="hour"
        indexLabel="Hour"
        series={TICKET_DAYS}
        height={320}
        locale="en-US"
      />
    </Card>
  ),
};

/** The same day as lines closed round the dial, so the two cycles' shapes compare at a glance. */
export const Lines: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 640 }}>
      <RadialChart
        textSize={textSize}
        label="Support tickets by hour"
        description="Average tickets opened in each hour"
        data={TICKETS_BY_HOUR}
        index="hour"
        indexLabel="Hour"
        series={TICKET_DAYS}
        variant="area"
        height={320}
        locale="en-US"
      />
    </Card>
  ),
};
