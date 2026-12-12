import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "@ui-organized/react";
import { TreeChart } from "@ui-organized/react-charts";
import { ORG_TEAMS, SYSTEM_PARTS, TEXT_SIZE_ARG } from "../chartData";

const meta: Meta<typeof TreeChart> = {
  title: "Components/Charts/Tree Chart",
  component: TreeChart,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: "How things nest: each node joined to the one it belongs to.",
      },
    },
  },
  argTypes: { textSize: TEXT_SIZE_ARG },
};

export default meta;
type Story = StoryObj<typeof TreeChart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    label: "What UI Organized is made of",
    description: "Its sections, their parts, and the docs pages each has",
    data: SYSTEM_PARTS,
    index: "part",
    value: "pages",
    indexLabel: "Part",
    valueLabel: "Pages",
    locale: "en-US",
  },
  render: (args) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <TreeChart {...args} />
    </Card>
  ),
};

/** A design system's sections and their parts, levels running left to right: a parent's name to its left, a part's to its right. */
export const Tree: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <TreeChart
        textSize={textSize}
        label="What UI Organized is made of"
        description="Its sections, their parts, and the docs pages each has"
        data={SYSTEM_PARTS}
        index="part"
        value="pages"
        indexLabel="Part"
        valueLabel="Pages"
        height={300}
        locale="en-US"
      />
    </Card>
  ),
};

/** The same shape top down, as an org chart: each team a box with its name, joined to the team it reports to. */
export const OrgChart: Story = {
  render: ({ textSize }) => (
    <Card padding="md" style={{ maxWidth: 720 }}>
      <TreeChart
        textSize={textSize}
        label="Who works on UI Organized"
        description="Each team, the team it reports to, and how many people are on it"
        data={ORG_TEAMS}
        index="team"
        value="people"
        indexLabel="Team"
        parentLabel="Reports to"
        valueLabel="People"
        orientation="vertical"
        height={240}
        locale="en-US"
      />
    </Card>
  ),
};
