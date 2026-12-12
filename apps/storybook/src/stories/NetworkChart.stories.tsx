import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { NetworkChart } from "@ui-organized/react-charts";
import { REVIEWERS, REVIEWS, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof NetworkChart> = {
  title: "Components/Charts/Network Chart",
  component: NetworkChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Who or what links to whom, coloured by group.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof NetworkChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Who reviewed whose work in November",
    description: "Each person by team, joined to everyone whose pull requests they reviewed",
    data: REVIEWERS,
    links: REVIEWS,
    index: "name",
    group: "team",
    source: "from",
    target: "to",
    value: "reviews",
    indexLabel: "Person",
    groupLabel: "Team",
    valueLabel: "Reviews",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <NetworkChart {...args} />
    </Card>
  ),
};

/** Fourteen people on four teams, each joined to everyone whose pull requests they reviewed: the more reviews, the wider the line. */
export const Network: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <NetworkChart
        textSize={textSize}
        label="Who reviewed whose work in November"
        description="Each person by team, joined to everyone whose pull requests they reviewed"
        data={REVIEWERS}
        links={REVIEWS}
        index="name"
        group="team"
        source="from"
        target="to"
        value="reviews"
        indexLabel="Person"
        groupLabel="Team"
        valueLabel="Reviews"
        height={320}
        locale="en-US"
      />
    </Card>
  ),
};
