import { Pricing, type PricingTier } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const plans = (raised: string[]): PricingTier[] => [
  {
    id: "free",
    name: "Free",
    price: { amount: "$0", unit: "/ month" },
    features: ["One project"],
    action: { label: "Start free" },
    highlighted: raised.includes("free"),
  },
  {
    id: "pro",
    name: "Pro",
    price: { amount: "$12", unit: "/ month" },
    features: ["Ten projects"],
    action: { label: "Choose Pro" },
    highlighted: raised.includes("pro"),
  },
];

export const pricingExamples: UsageExampleSet = {
  highlight: {
    layout: "fullscreen",
    Do: () => <Pricing padding="sm" headingLevel={3} title="Plans" tiers={plans(["pro"])} />,
    // Both raised: neither leads.
    Dont: () => (
      <Pricing padding="sm" headingLevel={3} title="Plans" tiers={plans(["free", "pro"])} />
    ),
  },

  unit: {
    layout: "fullscreen",
    Do: () => (
      <Pricing padding="sm" headingLevel={3} title="Plans" tiers={plans(["pro"]).slice(1)} />
    ),
    // A bare amount: monthly, yearly or once?
    Dont: () => (
      <Pricing
        padding="sm"
        headingLevel={3}
        title="Plans"
        tiers={plans(["pro"])
          .slice(1)
          .map((tier) => ({ ...tier, price: { amount: "$12" } }))}
      />
    ),
  },
};
