import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { WaffleChart } from "@ui-organized/react-charts";
import { MEMBER_PLANS, RENEWALS, RENEWALS_DUE, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof WaffleChart> = {
  title: "Components/Charts/Waffle Chart",
  component: WaffleChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "Parts of one whole as a grid of 100 squares, each a hundredth of it.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof WaffleChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "Members by plan",
    description: "Active memberships this month",
    data: MEMBER_PLANS,
    index: "plan",
    indexLabel: "Plan",
    value: "members",
    valueLabel: "Members",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 560 }}>
      <WaffleChart {...args} />
    </Card>
  ),
};

/**
 * Members by plan: each part's share rounded to whole squares by the largest
 * remainder, so the squares always number 100.
 */
export const Default: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 560 }}>
      <WaffleChart
        textSize={textSize}
        label="Members by plan"
        description="Active memberships this month"
        data={MEMBER_PLANS}
        index="plan"
        indexLabel="Plan"
        value="members"
        valueLabel="Members"
        locale="en-US"
      />
    </Card>
  ),
};

/**
 * `total`: one share against its whole. The squares past it are left
 * unfilled, and a single part needs no legend.
 */
export const ShareOfTotal: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 560 }}>
      <WaffleChart
        textSize={textSize}
        label="Renewals this year"
        description={`Of ${RENEWALS_DUE.toLocaleString("en-US")} memberships due for renewal`}
        data={RENEWALS}
        index="status"
        value="members"
        valueLabel="Members"
        total={RENEWALS_DUE}
        locale="en-US"
      />
    </Card>
  ),
};
