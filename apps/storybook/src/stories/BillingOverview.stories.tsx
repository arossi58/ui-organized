import type { Meta, StoryObj } from "@storybook/react-vite";
import { CreditCard } from "lucide-react";
import { Alert, Button } from "@ui-organized/react";
import {
  BillingOverview,
  type BillingOverviewProps,
  type BillingUsageMeter,
} from "@ui-organized/react-blocks";

/** A made-up account, so the stories show no real plan, card or invoice. */
const plan: BillingOverviewProps["plan"] = {
  name: "Team",
  price: "$48",
  period: "per month",
  description: "Renews on May 1, 2026.",
  badge: "Current plan",
  badgeTone: "info",
  features: ["10 seats", "50 GB of storage", "Priority support"],
};

const usage: BillingUsageMeter[] = [
  { label: "Seats", value: 8, max: 10, valueLabel: "8 of 10 seats" },
  {
    label: "Storage",
    value: 31,
    max: 50,
    valueLabel: "31 of 50 GB",
    description: "Resets on May 1.",
  },
  { label: "API requests", value: 18240, valueLabel: "18,240 this month" },
];

const paymentMethod: BillingOverviewProps["paymentMethod"] = {
  label: "Visa ending 4242",
  detail: "Expires 08/27",
  // An icon component, so the story needs no icon registered under a name.
  icon: CreditCard,
};

const upcoming: BillingOverviewProps["upcoming"] = {
  title: "Next invoice",
  rows: [
    { label: "Team plan", value: "$48.00", detail: "10 seats" },
    { label: "Extra storage", value: "$6.00", detail: "20 GB" },
    { label: "Tax", value: "$4.32" },
  ],
  total: { label: "Due May 1", value: "$58.32" },
  note: "Charged to the card on file.",
};

const INVOICES = [
  { id: "INV-0042", date: "Apr 1, 2026", amount: "$58.32" },
  { id: "INV-0041", date: "Mar 1, 2026", amount: "$52.32" },
  { id: "INV-0040", date: "Feb 1, 2026", amount: "$52.32" },
];

/** The caller's own table of past invoices. The block only gives it a heading. */
function Invoices() {
  const cell = { padding: "12px 0", borderBlockEnd: "1px solid var(--color-border-secondary)" };
  return (
    <table
      className="text-default-body-medium"
      style={{ inlineSize: "100%", borderCollapse: "collapse", textAlign: "start" }}
    >
      <thead>
        <tr>
          {["Invoice", "Issued", "Amount"].map((heading) => (
            <th key={heading} scope="col" style={{ ...cell, textAlign: "start" }}>
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {INVOICES.map((invoice) => (
          <tr key={invoice.id}>
            <td style={cell}>{invoice.id}</td>
            <td style={cell}>{invoice.date}</td>
            <td style={cell}>{invoice.amount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const planActions = (
  <>
    <Button size="sm">Change plan</Button>
    <Button size="sm" intent="ghost">
      Cancel plan
    </Button>
  </>
);

const paymentActions = (
  <Button size="sm" intent="secondary">
    Update card
  </Button>
);

/** A page's own surface and vertical padding, which an app shell gives its content. */
const page = { paddingBlock: 32, backgroundColor: "var(--color-surface-primary)" };

const meta: Meta<typeof BillingOverview> = {
  title: "Components/App Blocks/BillingOverview",
  component: BillingOverview,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "An account's plan, usage, payment method and next invoice, as cards that only display.",
      },
    },
  },
  argTypes: {
    columns: { control: "inline-radio", options: [1, 2] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof BillingOverview>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Billing",
    description: "Your plan, what you have used and what is due next.",
    columns: 2,
    tone: "default",
    padding: "md",
    width: "lg",
    plan,
    usage,
    usageTitle: "Usage this month",
    paymentMethod,
    paymentTitle: "Payment method",
    upcoming,
  },
};

/** Everything at once, inside a page that pads its own content: the block adds no padding. */
export const Default: Story = {
  render: () => (
    <div style={page}>
      <BillingOverview
        data-testid="billing-default"
        title="Billing"
        description="Your plan, what you have used and what is due next."
        plan={plan}
        planActions={planActions}
        usage={usage}
        usageTitle="Usage this month"
        paymentMethod={paymentMethod}
        paymentTitle="Payment method"
        paymentActions={paymentActions}
        upcoming={upcoming}
        invoices={<Invoices />}
        invoicesTitle="Invoices"
      />
    </div>
  ),
};

/** A failed payment in the notice, a card about to expire, and a meter over its allowance. */
export const NeedsAttention: Story = {
  render: () => (
    <div style={page}>
      <BillingOverview
        data-testid="billing-attention"
        title="Billing"
        notice={
          <Alert variant="error" title="Your last payment failed">
            Update your card by May 8 to keep the Team plan.
          </Alert>
        }
        plan={{ ...plan, badge: "Past due", badgeTone: "error" }}
        usage={[
          { label: "Seats", value: 12, max: 10, valueLabel: "12 of 10 seats" },
          { label: "Storage", value: 50, max: 50, valueLabel: "50 of 50 GB" },
        ]}
        usageTitle="Usage this month"
        paymentMethod={{ ...paymentMethod, badge: "Expiring soon", badgeTone: "caution" }}
        paymentTitle="Payment method"
        paymentActions={paymentActions}
        upcoming={upcoming}
      />
    </div>
  ),
};

/** One column at every width, as a settings page's narrow column holds it. */
export const OneColumn: Story = {
  render: () => (
    <div style={{ ...page, maxInlineSize: 560 }}>
      <BillingOverview
        data-testid="billing-one"
        aria-label="Billing"
        columns={1}
        plan={plan}
        planActions={planActions}
        paymentMethod={paymentMethod}
        paymentTitle="Payment method"
        paymentActions={paymentActions}
      />
    </div>
  ),
};

/** A plan alone, on a free account with nothing to pay: one column, whatever `columns` says. */
export const PlanOnly: Story = {
  render: () => (
    <div style={page}>
      <BillingOverview
        data-testid="billing-plan"
        aria-label="Billing"
        plan={{
          name: "Free",
          description: "For one person getting started.",
          features: ["1 seat", "1 GB of storage"],
        }}
        planActions={<Button size="sm">Upgrade</Button>}
      />
    </div>
  ),
};

/** As a page section of its own: an inverse band with Section's padding and width. */
export const Inverse: Story = {
  render: () => (
    <BillingOverview
      data-testid="billing-inverse"
      tone="inverse"
      padding="md"
      width="lg"
      title="Billing"
      plan={plan}
      usage={usage.slice(0, 2)}
      usageTitle="Usage this month"
      paymentMethod={paymentMethod}
      paymentTitle="Payment method"
      upcoming={upcoming}
    />
  ),
};
