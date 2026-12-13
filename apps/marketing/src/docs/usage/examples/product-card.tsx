import { ProductCard, Section, type Product } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each card's title is an h3.
// A drawn picture, so the examples fetch nothing. A card is not a section, so
// each example sets it in one, as a page would.

const lamp: Product = {
  id: "desk-lamp",
  title: "Arc desk lamp",
  href: "#",
  description: "Lighting",
  image: { src: drawnPicture("dawn", 1200, 900), alt: "", width: 1200, height: 900 },
  price: { amount: "$84.00" },
  rating: { value: 4.6, count: 128 },
};

const card = (product: Product) => (
  <Section padding="sm" aria-label="Product">
    <ProductCard aspectRatio="landscape" product={product} addLabel="Add to cart" />
  </Section>
);

export const productCardExamples: UsageExampleSet = {
  badges: {
    layout: "fullscreen",
    Do: () => card({ ...lamp, badges: [{ label: "New", variant: "brand" }] }),
    // Five labels over one picture.
    Dont: () =>
      card({
        ...lamp,
        badges: [
          { label: "New", variant: "brand" },
          { label: "Sale", variant: "error" },
          { label: "Staff pick" },
          { label: "Last few", variant: "caution" },
          { label: "Free returns", variant: "success" },
        ],
      }),
  },

  price: {
    layout: "fullscreen",
    Do: () => card({ ...lamp, price: { amount: "$84.00", compareAt: "$105.00" } }),
    // Both prices and the saving, written into the amount.
    Dont: () => card({ ...lamp, price: { amount: "$84.00 (was $105.00, save 20%)" } }),
  },
};
