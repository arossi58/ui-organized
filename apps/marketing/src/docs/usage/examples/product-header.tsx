import { ProductHeader, type ProductHeaderOption } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const size: ProductHeaderOption = {
  name: "size",
  label: "Size",
  values: [
    { value: "s", label: "Small" },
    { value: "m", label: "Medium" },
    { value: "l", label: "Large" },
  ],
};

const base = {
  padding: "sm",
  headingLevel: 3,
  title: "Ridge planter",
  quantityLabel: "Quantity",
  addLabel: "Add to order",
} as const;

export const productHeaderExamples: UsageExampleSet = {
  price: {
    layout: "fullscreen",
    Do: () => <ProductHeader {...base} price={{ amount: "$24.00", compareAt: "$32.00" }} />,
    // The old price is one more number in a sentence: nothing says which is which.
    Dont: () => <ProductHeader {...base} price={{ amount: "$24.00" }} stock="Was $32.00" />,
  },

  unavailable: {
    layout: "fullscreen",
    Do: () => (
      <ProductHeader
        {...base}
        price={{ amount: "$32.00" }}
        stock="Back in May"
        unavailable
        unavailableLabel="Sold out"
      />
    ),
    // The button still works, beside a line that says there are none.
    Dont: () => <ProductHeader {...base} price={{ amount: "$32.00" }} stock="Sold out" />,
  },

  options: {
    layout: "fullscreen",
    containOverlays: true,
    Do: () => (
      <ProductHeader {...base} price={{ amount: "$32.00" }} options={[size]} showQuantity={false} />
    ),
    // Three choices, hidden until the list is opened.
    Dont: () => (
      <ProductHeader
        {...base}
        price={{ amount: "$32.00" }}
        options={[{ ...size, type: "select" }]}
        showQuantity={false}
      />
    ),
  },
};
