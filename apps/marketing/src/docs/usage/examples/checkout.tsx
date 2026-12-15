import { Checkout, type CheckoutProps, type CheckoutSection } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3
// and the order's is an h4.

/** Where a payment provider mounts its own element. */
const provider = (
  <div
    style={{
      padding: "var(--spacing-space-05)",
      border: "1px dashed var(--color-border-primary)",
      borderRadius: "var(--border-radius-03)",
      color: "var(--color-content-secondary)",
      font: "var(--typography-default-body-small)",
      textAlign: "center",
    }}
  >
    Your payment provider's element goes here.
  </div>
);

const payment: CheckoutSection = { id: "payment", title: "Payment", content: provider };

/** What the order needs, under titles a reader can name, each with its autofill token. */
const sections: CheckoutSection[] = [
  {
    id: "contact",
    title: "Contact",
    fields: [
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
    ],
  },
  {
    id: "address",
    title: "Shipping address",
    fields: [
      {
        name: "given",
        label: "First name",
        required: true,
        width: "half",
        autoComplete: "shipping given-name",
      },
      {
        name: "family",
        label: "Last name",
        required: true,
        width: "half",
        autoComplete: "shipping family-name",
      },
      {
        name: "line1",
        label: "Address",
        required: true,
        autoComplete: "shipping address-line1",
      },
      {
        name: "postcode",
        label: "Postal code",
        required: true,
        autoComplete: "shipping postal-code",
      },
    ],
  },
  payment,
];

/** The same and more, in one run, with no tokens for the browser to fill from. */
const heap: CheckoutSection[] = [
  {
    id: "details",
    title: "Your details",
    fields: [
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel", required: true },
      { name: "birthday", label: "Date of birth", required: true },
      { name: "given", label: "First name", required: true },
      { name: "family", label: "Last name", required: true },
      { name: "line1", label: "Address", required: true },
      { name: "postcode", label: "Postal code", required: true },
      { name: "found", label: "How did you hear about us?", required: true },
    ],
  },
  payment,
];

const brief: CheckoutSection[] = [
  {
    id: "contact",
    title: "Contact",
    fields: [
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
    ],
  },
  payment,
];

const shared = {
  padding: "sm",
  headingLevel: 3,
  title: "Checkout",
  summaryTitle: "Order summary",
  summary: {
    rows: [
      { label: "Subtotal", value: "$68.00" },
      { label: "Shipping", value: "$6.00" },
    ],
    total: { label: "Total", value: "$74.00" },
  },
  submitLabel: "Pay $74.00",
} satisfies Partial<CheckoutProps>;

export const checkoutExamples: UsageExampleSet = {
  sections: {
    layout: "fullscreen",
    Do: () => <Checkout {...shared} sections={sections} />,
    // Eight required fields under one title, three of them nothing to do with the order.
    Dont: () => <Checkout {...shared} sections={heap} />,
  },

  submit: {
    layout: "fullscreen",
    Do: () => <Checkout {...shared} sections={brief} />,
    // Nothing says this is the press that pays, or how much.
    Dont: () => <Checkout {...shared} sections={brief} submitLabel="Continue" />,
  },
};
