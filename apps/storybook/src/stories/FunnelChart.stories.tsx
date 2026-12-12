import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { FunnelChart } from "@ui-organized/react-charts";
import { HIRING, SIGNUPS, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof FunnelChart> = {
  title: "Components/Charts/Funnel Chart",
  component: FunnelChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How many reach each stage of a process, and the share that moves on.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof FunnelChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Sign-ups in November",
    description: "People at each stage, from a first visit to paying",
    data: SIGNUPS,
    index: "stage",
    indexLabel: "Stage",
    value: "people",
    valueLabel: "People",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <FunnelChart {...args} />
    </Card>
  ),
};

/** A sign-up funnel: each stage's bar centred on one line, with the share of the stage before written between each pair. */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <FunnelChart
        textSize={textSize}
        label="Sign-ups in November"
        description="People at each stage, from a first visit to paying"
        data={SIGNUPS}
        index="stage"
        indexLabel="Stage"
        value="people"
        valueLabel="People"
        locale="en-US"
      />
    </Card>
  ),
};

/** `orientation="vertical"`: stages run across, for a few short stage names. */
export const Vertical: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <FunnelChart
        textSize={textSize}
        label="Hiring this quarter"
        description="Candidates at each stage"
        data={HIRING}
        index="stage"
        indexLabel="Stage"
        value="candidates"
        valueLabel="Candidates"
        orientation="vertical"
        locale="en-US"
      />
    </Card>
  ),
};
