import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import {
  ComparisonTable,
  type ComparisonGroup,
  type ComparisonPlan,
} from "@ui-organized/react-blocks";

const plans: ComparisonPlan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "Free for one person",
    action: { label: "Start free", href: "#starter" },
  },
  {
    id: "team",
    name: "Team",
    description: "$12 a seat a month",
    badge: "Most popular",
    highlighted: true,
    action: { label: "Try Team", href: "#team" },
  },
  {
    id: "studio",
    name: "Studio",
    description: "For many teams at once",
    action: { label: "Talk to us", href: "#studio" },
  },
];

const groups: ComparisonGroup[] = [
  {
    id: "basics",
    features: [
      {
        id: "projects",
        label: "Projects",
        values: { starter: "3", team: "Unlimited", studio: "Unlimited" },
      },
      {
        id: "libraries",
        label: "Shared libraries",
        description: "Components every project can use",
        values: { starter: false, team: true, studio: true },
      },
      {
        id: "history",
        label: "Version history",
        values: { starter: "7 days", team: "90 days", studio: "Forever" },
      },
    ],
  },
  {
    id: "collaboration",
    title: "Collaboration",
    features: [
      { id: "comments", label: "Comments", values: { starter: true, team: true, studio: true } },
      {
        id: "guests",
        label: "Guest seats",
        description: "People outside the team who can view and comment",
        values: { starter: false, team: "5", studio: "Unlimited" },
      },
      { id: "branching", label: "Branching", values: { starter: false, team: true, studio: true } },
    ],
  },
  {
    id: "security",
    title: "Security",
    features: [
      { id: "sso", label: "Single sign-on", values: { studio: true } },
      { id: "audit", label: "Audit log", values: { team: "30 days", studio: "1 year" } },
    ],
  },
];

const four: ComparisonPlan[] = [
  { id: "starter", name: "Starter" },
  { id: "team", name: "Team", highlighted: true, badge: "Most popular" },
  { id: "studio", name: "Studio" },
  { id: "campus", name: "Campus" },
];

const fourGroups: ComparisonGroup[] = groups.map((group) => ({
  ...group,
  features: group.features.map((feature) => ({
    ...feature,
    values: { ...feature.values, campus: feature.values.studio ?? true },
  })),
}));

const meta: Meta<typeof ComparisonTable> = {
  title: "Components/Blocks/ComparisonTable",
  component: ComparisonTable,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A heading over a table of what each plan includes: a column a plan, a row a feature, and the features in named groups. `true` draws a check and `false` a dash, each named in words for a screen reader; any other value is shown as it is. One plan can be `highlighted`, which tints its column and makes its button primary. When the column is too narrow for every plan, the table scrolls sideways in a focusable group, with the features held at the start.",
      },
    },
  },
  argTypes: {
    align: { control: "inline-radio", options: ["center", "start"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof ComparisonTable>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    title: "Compare plans",
    plans,
    groups,
  },
};

/** Three plans, each with a line and a button, over three groups of features. */
export const Default: Story = {
  render: () => (
    <ComparisonTable
      data-testid="comparison-default"
      eyebrow="Plans"
      title="Compare plans"
      description="Every plan includes the full component library. Pick the one that fits how many people share it."
      plans={plans}
      groups={groups}
    />
  ),
};

/** The heading at the start, on a subtle band, with a footer under the table. */
export const Subtle: Story = {
  render: () => (
    <ComparisonTable
      data-testid="comparison-subtle"
      tone="subtle"
      align="start"
      title="What each plan includes"
      plans={plans}
      groups={groups}
      footer={
        <div>
          <Button intent="link" href="#faq">
            Questions about billing?
          </Button>
        </div>
      }
    />
  ),
};

/** Four plans with names alone, on an inverse band. */
export const Inverse: Story = {
  render: () => (
    <ComparisonTable
      data-testid="comparison-inverse"
      tone="inverse"
      title="Every plan, side by side"
      plans={four}
      groups={fourGroups}
    />
  ),
};
