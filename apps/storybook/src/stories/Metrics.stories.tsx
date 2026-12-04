import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, SectionFooter } from "@ui-organized/react";
import { Metrics, type MetricItem } from "@ui-organized/react-blocks";

const METRICS: MetricItem[] = [
  {
    label: "Teams on board",
    value: "12,400",
    delta: "+18%",
    trend: "up",
    description: "since last year",
  },
  {
    label: "Uptime",
    value: "99.98%",
    description: "over the last 90 days",
  },
  {
    label: "Median reply",
    value: "4 min",
    delta: "-2 min",
    trend: "down",
    sentiment: "positive",
    description: "vs last quarter",
  },
  {
    label: "Countries",
    value: "140",
    delta: "+12",
    trend: "up",
    description: "since last year",
  },
];

/** The same numbers with nothing under them: a band of headline figures. */
const HEADLINES: MetricItem[] = [
  { label: "Teams on board", value: "12,400" },
  { label: "Uptime", value: "99.98%" },
  { label: "Countries", value: "140" },
];

const meta: Meta<typeof Metrics> = {
  title: "Components/Blocks/Metrics",
  component: Metrics,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A heading over a row of numbers, each a Stat: a label, the number and how it has moved. `plain` sets each number on the section and `cards` puts each in a Card. The row is two across from 30rem and shows all its columns from 45rem; narrower, it is one column.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["plain", "cards"] },
    columns: { control: "inline-radio", options: [2, 3, 4] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Metrics>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "plain",
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "By the numbers",
    title: "Built to keep up",
    description: "What the last year looked like, in four figures.",
    items: METRICS,
  },
};

/** Four numbers on the section, each with how it moved and against what. */
export const Default: Story = {
  render: () => (
    <Metrics
      data-testid="metrics-plain"
      eyebrow="By the numbers"
      title="Built to keep up"
      description="What the last year looked like, in four figures."
      items={METRICS}
    />
  ),
};

/** Each number in a Card, on a subtle band, with a footer under the row. */
export const Cards: Story = {
  render: () => (
    <Metrics
      data-testid="metrics-cards"
      variant="cards"
      tone="subtle"
      title="This quarter"
      items={METRICS.slice(0, 3)}
      footer={<SectionFooter actions={<Button intent="secondary">See the status page</Button>} />}
    />
  ),
};

/** Three headline figures under a centred heading, with no deltas. */
export const Centered: Story = {
  render: () => (
    <Metrics
      data-testid="metrics-center"
      align="center"
      title="Trusted around the world"
      items={HEADLINES}
    />
  ),
};

/** An inverse band of cards: the cards and the deltas follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Metrics
      data-testid="metrics-inverse"
      tone="inverse"
      variant="cards"
      title="This quarter"
      items={METRICS}
    />
  ),
};
