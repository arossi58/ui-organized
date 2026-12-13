import { Button } from "@ui-organized/react";
import { BillingOverview, type BillingOverviewProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each card's title is an h3.
// The block is named by `aria-label`, since these examples show no title.

const shared = {
  padding: "sm",
  headingLevel: 3,
  "aria-label": "Billing",
} satisfies Partial<BillingOverviewProps>;

const plan: BillingOverviewProps["plan"] = { name: "Team", price: "$48", period: "per month" };

export const billingOverviewExamples: UsageExampleSet = {
  "meter-words": {
    layout: "fullscreen",
    Do: () => (
      <BillingOverview
        {...shared}
        plan={plan}
        usageTitle="Usage"
        usage={[
          { label: "Seats", value: 8, max: 10, valueLabel: "8 of 10 seats" },
          { label: "Storage", value: 31, max: 50, valueLabel: "31 of 50 GB" },
        ]}
      />
    ),
    // A percentage of what? The reader can't tell how many seats are left.
    Dont: () => (
      <BillingOverview
        {...shared}
        plan={plan}
        usageTitle="Usage"
        usage={[
          { label: "Seats", value: 8, max: 10, valueLabel: "80%" },
          { label: "Storage", value: 31, max: 50, valueLabel: "62%" },
        ]}
      />
    ),
  },

  "payment-summary": {
    layout: "fullscreen",
    Do: () => (
      <BillingOverview
        {...shared}
        plan={plan}
        paymentTitle="Payment method"
        paymentMethod={{ label: "Visa ending 4242", detail: "Expires 08/27" }}
        paymentActions={
          <Button size="sm" intent="secondary">
            Update card
          </Button>
        }
      />
    ),
    // A whole number on screen, and no way to change it. (A test number, not a real card.)
    Dont: () => (
      <BillingOverview
        {...shared}
        plan={plan}
        paymentTitle="Payment method"
        paymentMethod={{ label: "4242 4242 4242 4242", detail: "08/27" }}
      />
    ),
  },
};
