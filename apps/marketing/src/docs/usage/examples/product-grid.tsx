import { EmptyState } from "@ui-organized/react";
import { ProductGrid, type Product } from "@ui-organized/react-blocks";
import { drawnPicture } from "../../../../../storybook/src/galleryImages";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Drawn pictures, so the examples fetch nothing. Rows, so two products fit a card.

const picture = (scene: "dawn" | "meadow") => ({
  src: drawnPicture(scene, 1200, 1200),
  alt: "",
  width: 1200,
  height: 1200,
});

const products: Product[] = [
  {
    id: "desk-lamp",
    title: "Arc desk lamp",
    href: "#",
    image: picture("dawn"),
    price: { amount: "$84.00" },
  },
  {
    id: "notebook",
    title: "Dot grid notebook",
    href: "#",
    image: picture("meadow"),
    price: { amount: "$16.00" },
  },
];

const sort = {
  label: "Sort by",
  options: [
    { value: "featured", label: "Featured" },
    { value: "price", label: "Price, low to high" },
  ],
};

export const productGridExamples: UsageExampleSet = {
  count: {
    layout: "fullscreen",
    containOverlays: true,
    Do: () => (
      <ProductGrid
        padding="sm"
        headingLevel={3}
        variant="list"
        title="For the desk"
        products={products}
        countLabel="2 products"
      />
    ),
    // A sentence where a count would do, read out in full on every change when it is announced.
    Dont: () => (
      <ProductGrid
        padding="sm"
        headingLevel={3}
        variant="list"
        title="For the desk"
        products={products}
        countLabel="Showing 2 of 2 products that match your filters, in the featured order"
      />
    ),
  },

  empty: {
    layout: "fullscreen",
    containOverlays: true,
    Do: () => (
      <ProductGrid
        padding="sm"
        headingLevel={3}
        title="For the desk"
        products={[]}
        countLabel="0 products"
        sort={sort}
        defaultSortValue="featured"
        noProducts={
          <EmptyState
            size="sm"
            headingLevel={4}
            icon="search"
            title="Nothing matches"
            description="Try a wider price range."
          />
        }
      />
    ),
    // A heading and a sort over nothing.
    Dont: () => (
      <ProductGrid
        padding="sm"
        headingLevel={3}
        title="For the desk"
        products={[]}
        countLabel="0 products"
        sort={sort}
        defaultSortValue="featured"
      />
    ),
  },
};
