import { Button, EmptyState } from "@ui-organized/react";
import { Cart, type CartLine, type CartProps } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const picture = (scene: "meadow" | "coast") => ({
  src: drawnPicture(scene, 240, 240),
  alt: "",
  width: 240,
  height: 240,
});

const lines: CartLine[] = [
  {
    id: "meadow",
    title: "Meadow print",
    description: "A3, unframed",
    image: picture("meadow"),
    price: { amount: "$24.00", note: "each" },
    quantity: 3,
    total: "$72.00",
  },
  {
    id: "coast",
    title: "Coast print",
    description: "A2, oak frame",
    image: picture("coast"),
    price: { amount: "$68.00", note: "each" },
    quantity: 1,
    total: "$68.00",
  },
];

const shared = {
  variant: "page",
  padding: "sm",
  headingLevel: 3,
  title: "Your cart",
  checkoutLabel: "Checkout",
  empty: null,
} satisfies Partial<CartProps>;

export const cartExamples: UsageExampleSet = {
  empty: {
    layout: "fullscreen",
    Do: () => (
      <Cart
        {...shared}
        lines={[]}
        empty={
          <EmptyState
            title="Your cart is empty"
            description="Prints you add show up here."
            actions={<Button size="sm">Browse the prints</Button>}
          />
        }
      />
    ),
    // A dead end: nothing to press, and nowhere to go.
    Dont: () => <Cart {...shared} lines={[]} empty={<p>There is nothing in your cart.</p>} />,
  },

  summary: {
    layout: "fullscreen",
    Do: () => (
      <Cart
        {...shared}
        lines={lines.slice(1)}
        summary={{
          rows: [
            { label: "Subtotal", value: "$68.00" },
            { label: "Delivery", value: "$6.00", detail: "Standard, 3 to 5 days" },
          ],
          total: { label: "Total", value: "$74.00" },
        }}
      />
    ),
    // One sum, and no word on what is added to it at the next step.
    Dont: () => (
      <Cart
        {...shared}
        lines={lines.slice(1)}
        summary={{ total: { label: "Subtotal", value: "$68.00" } }}
      />
    ),
  },

  total: {
    layout: "fullscreen",
    Do: () => <Cart {...shared} lines={lines.slice(0, 1)} />,
    // Three of them, and only the price of one.
    Dont: () => (
      <Cart
        {...shared}
        lines={lines.slice(0, 1).map(({ total: _total, ...line }) => ({
          ...line,
          price: { amount: "$24.00" },
        }))}
      />
    ),
  },
};
