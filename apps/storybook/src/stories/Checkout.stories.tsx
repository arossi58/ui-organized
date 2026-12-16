import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Checkout,
  type CheckoutLine,
  type CheckoutProps,
  type CheckoutSection,
} from "@ui-organized/react-blocks";
import { drawnPicture } from "../galleryImages";

type Status = NonNullable<CheckoutProps["status"]>;

/**
 * Where a payment provider mounts its own element. The block draws no card
 * field: this box stands in for the provider's.
 */
const placeholder: CSSProperties = {
  padding: "var(--spacing-space-06)",
  border: "1px dashed var(--color-border-primary)",
  borderRadius: "var(--border-radius-04)",
  color: "var(--color-content-secondary)",
  font: "var(--type-size-body-medium) / var(--type-leading-body-medium) var(--type-font-body)",
  textAlign: "center",
};
const payment = <div style={placeholder}>Your payment provider's element goes here.</div>;

const SECTIONS: CheckoutSection[] = [
  {
    id: "contact",
    title: "Contact",
    description: "We send your receipt and delivery updates here.",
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
        name: "city",
        label: "City",
        required: true,
        width: "half",
        autoComplete: "shipping address-level2",
      },
      {
        name: "postcode",
        label: "Postal code",
        required: true,
        width: "half",
        autoComplete: "shipping postal-code",
      },
      {
        name: "country",
        label: "Country",
        type: "select",
        required: true,
        defaultValue: "us",
        options: [
          { value: "us", label: "United States" },
          { value: "ca", label: "Canada" },
          { value: "mx", label: "Mexico" },
        ],
      },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    name: "delivery",
    required: true,
    choices: [
      { value: "standard", label: "Standard", description: "3 to 5 working days", price: "Free" },
      { value: "express", label: "Express", description: "Next working day", price: "$9.00" },
      { value: "collect", label: "Collect from the studio", description: "Ready in 2 hours" },
    ],
  },
  { id: "payment", title: "Payment", content: payment },
];

const SHORT_SECTIONS: CheckoutSection[] = [SECTIONS[0]!, SECTIONS[2]!, SECTIONS[3]!];

const image = (scene: Parameters<typeof drawnPicture>[0]) => ({
  src: drawnPicture(scene, 240, 240),
  alt: "",
  width: 240,
  height: 240,
});

const LINES: CheckoutLine[] = [
  {
    id: "meadow",
    title: "Meadow print",
    description: "A3, unframed",
    image: image("meadow"),
    price: { amount: "$24.00" },
    quantity: 2,
    total: "$48.00",
  },
  {
    id: "coast",
    title: "Coast print",
    description: "A2, oak frame",
    image: image("coast"),
    price: { amount: "$68.00", compareAt: "$80.00" },
    quantity: 1,
  },
];

const SUMMARY: CheckoutProps["summary"] = {
  rows: [
    { label: "Subtotal", value: "$116.00" },
    { label: "Shipping", value: "Free", detail: "Standard, 3 to 5 working days" },
    { label: "Tax", value: "$9.28" },
  ],
  total: { label: "Total", value: "$125.28" },
};

const terms = (
  <p>
    By paying you agree to the <a href="#terms">terms of sale</a>.
  </p>
);

const FILLED = {
  email: "vinny@example.com",
  given: "Vinny",
  family: "Rossi",
  line1: "14 Larch Lane",
  city: "Portland",
  postcode: "97201",
  delivery: "standard",
};

/**
 * What a caller does with the values, played by a timer: `submitting` for a
 * moment, then `error`, as a declined card would be. A real page takes the
 * payment here, and moves on when it succeeds.
 */
function useSending(): [Status, CheckoutProps["onCheckoutSubmit"]] {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return [
    status,
    () => {
      setStatus("submitting");
      timer.current = setTimeout(() => setStatus("error"), 600);
    },
  ];
}

const BASE = {
  sections: SECTIONS,
  lines: LINES,
  summary: SUMMARY,
  summaryTitle: "Order summary",
  submitLabel: "Pay $125.28",
  errorMessage: "Your payment did not go through. Check your details and try again.",
  terms,
} satisfies Partial<CheckoutProps>;

/** A Checkout whose submissions are "sent" by `useSending`. */
function Sending(props: Partial<CheckoutProps>) {
  const [status, send] = useSending();
  return <Checkout {...BASE} status={status} onCheckoutSubmit={send} {...props} />;
}

const meta: Meta<typeof Checkout> = {
  title: "Components/Blocks/Checkout",
  component: Checkout,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A checkout form in titled groups that validates itself, beside or over the order it pays for.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["split", "stacked"] },
    status: { control: "inline-radio", options: ["idle", "submitting", "error"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Checkout>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "split",
    status: "idle",
    tone: "default",
    padding: "md",
    width: "lg",
    title: "Checkout",
    ...BASE,
  },
};

/** The order beside the form. Submit it empty to see it validate; filled in, the story plays a declined payment. */
export const Default: Story = {
  render: () => <Sending data-testid="checkout" title="Checkout" />,
};

/** One column, the order over the form, with a `summaryNote` between the lines and the sums. */
export const Stacked: Story = {
  render: () => (
    <Sending
      data-testid="checkout-stacked"
      layout="stacked"
      tone="subtle"
      title="Checkout"
      sections={SHORT_SECTIONS}
      defaultValues={{ delivery: "standard" }}
      summaryNote={<p>Gift wrap is free on this order.</p>}
    />
  ),
};

/** The order's sums alone, with no lines over them. */
export const SumsOnly: Story = {
  render: () => (
    <Sending
      data-testid="checkout-sums"
      title="Checkout"
      description="One step, and it is yours."
      sections={SHORT_SECTIONS}
      lines={undefined}
    />
  ),
};

/** What a failed payment looks like: the error over the button, a server's error under its field, and what was typed kept. */
export const Failed: Story = {
  render: () => (
    <Checkout
      {...BASE}
      data-testid="checkout-failed"
      title="Checkout"
      defaultValues={{ ...FILLED, postcode: "9720" }}
      status="error"
      errors={{ postcode: "We do not recognise this postal code." }}
    />
  ),
};

/** An inverse band: the fields, the radio cards and the order follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Sending
      data-testid="checkout-inverse"
      tone="inverse"
      title="Checkout"
      sections={SHORT_SECTIONS}
      defaultValues={{ delivery: "express" }}
    />
  ),
};
