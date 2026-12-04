import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pricing, type PricingPeriod, type PricingTier } from "@ui-organized/react-blocks";

const PERIODS: PricingPeriod[] = [
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly", badge: "Save 20%" },
];

const TIERS: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For a single shop getting going.",
    price: {
      month: { amount: "$0", unit: "/ month" },
      year: { amount: "$0", unit: "/ month", note: "Free for good" },
    },
    features: ["One shop", "Live totals", "A daily export"],
    action: { label: "Start free", href: "#starter" },
  },
  {
    id: "growth",
    name: "Growth",
    description: "For a shop with a team behind it.",
    badge: "Most popular",
    highlighted: true,
    price: {
      month: { amount: "$24", unit: "/ month" },
      year: { amount: "$19", unit: "/ month", note: "$228 billed yearly" },
    },
    features: ["Five shops", "Hourly exports", "Alerts by email", "Read-only seats for finance"],
    action: { label: "Choose Growth", href: "#growth" },
  },
  {
    id: "scale",
    name: "Scale",
    description: "For several shops and the people who run them.",
    price: {
      month: { amount: "$80", unit: "/ month" },
      year: { amount: "$64", unit: "/ month", note: "$768 billed yearly" },
    },
    features: [
      "Unlimited shops",
      "Exports to your own bucket",
      "A year of audit log",
      "Roles for every team",
    ],
    action: { label: "Talk to us", href: "#scale" },
  },
];

const meta: Meta<typeof Pricing> = {
  title: "Components/Blocks/Pricing",
  component: Pricing,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A heading over a card per plan. With two or more `periods`, a switch above the plans changes every price at once. Amounts arrive formatted: the block does no currency maths. The plans sit side by side once they all fit, and stack before that.",
      },
    },
  },
  argTypes: {
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Pricing>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Pricing",
    title: "A plan for every shop",
    description: "Start free, and move up when the shop does.",
    tiers: TIERS,
    periods: PERIODS,
  },
};

/** Three plans with a monthly and yearly switch; the middle plan is raised and its button primary. */
export const Default: Story = {
  render: () => (
    <Pricing
      data-testid="pricing-default"
      eyebrow="Pricing"
      title="A plan for every shop"
      description="Start free, and move up when the shop does."
      periods={PERIODS}
      tiers={TIERS}
      footer={
        <p className="text-default-body-small" style={{ margin: 0, textAlign: "center" }}>
          Prices exclude tax. Cancel at any time.
        </p>
      }
    />
  ),
};

/** Two plans and one price each, aligned to the start: no period switch. */
export const TwoPlans: Story = {
  render: () => (
    <Pricing
      data-testid="pricing-two"
      align="start"
      title="Simple pricing"
      tiers={[
        {
          id: "free",
          name: "Free",
          price: { amount: "$0" },
          features: ["One shop", "A daily export"],
          action: { label: "Start free", href: "#free" },
        },
        {
          id: "pro",
          name: "Pro",
          highlighted: true,
          price: { amount: "$24", unit: "/ month" },
          features: ["Five shops", "Hourly exports", "Alerts by email"],
          action: { label: "Choose Pro", href: "#pro" },
        },
      ]}
    />
  ),
};

/** Four plans on a subtle band: two by two until the section is wide enough for all four. */
export const FourPlans: Story = {
  render: () => (
    <Pricing
      data-testid="pricing-four"
      tone="subtle"
      title="Plans"
      periods={PERIODS}
      tiers={[
        ...TIERS,
        {
          id: "enterprise",
          name: "Enterprise",
          description: "For a business with its own rules.",
          price: { amount: "Custom" },
          features: ["Single sign-on", "A named contact"],
          action: { label: "Contact sales", href: "#enterprise" },
        },
      ]}
    />
  ),
};

/** An inverse band: the cards, the switch and the buttons follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Pricing
      data-testid="pricing-inverse"
      tone="inverse"
      title="Ready when you are"
      periods={PERIODS}
      tiers={TIERS}
    />
  ),
};
