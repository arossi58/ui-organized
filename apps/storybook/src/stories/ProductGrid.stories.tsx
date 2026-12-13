import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import { ProductGrid, type Product } from "@ui-organized/react-blocks";
import { PRODUCTS, SORT } from "../productData";

const meta: Meta<typeof ProductGrid> = {
  title: "Components/Blocks/ProductGrid",
  component: ProductGrid,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A list of products as cards or rows, under a toolbar with a count and a sort.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["grid", "list"] },
    columns: { control: "inline-radio", options: [2, 3, 4] },
    aspectRatio: { control: "inline-radio", options: ["square", "landscape", "portrait"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof ProductGrid>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "grid",
    columns: 3,
    aspectRatio: "square",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Shop",
    title: "For the desk",
    description: "Small things that make a long day at a desk a better one.",
    products: PRODUCTS,
    addLabel: "Add to cart",
    unavailableLabel: "Sold out",
    countLabel: "6 products",
    sort: SORT,
    defaultSortValue: "featured",
  },
};

/** Six products three across, under a count and a sort, with a button to load more. */
export const Default: Story = {
  render: () => (
    <ProductGrid
      data-testid="product-grid"
      eyebrow="Shop"
      title="For the desk"
      description="Small things that make a long day at a desk a better one."
      products={PRODUCTS}
      addLabel="Add to cart"
      unavailableLabel="Sold out"
      countLabel="6 products"
      sort={SORT}
      defaultSortValue="featured"
      footer={<Button intent="secondary">Load more</Button>}
    />
  ),
};

/** A row a product on a subtle band, the image at each row's start. */
export const List: Story = {
  render: () => (
    <ProductGrid
      data-testid="product-grid-list"
      variant="list"
      tone="subtle"
      width="md"
      title="Back in stock"
      products={PRODUCTS.slice(0, 3)}
      addLabel="Add to cart"
      unavailableLabel="Sold out"
    />
  ),
};

/** Four across at the widest, in portrait, with no toolbar and no buttons. */
export const FourColumns: Story = {
  render: () => (
    <ProductGrid
      data-testid="product-grid-four"
      columns={4}
      aspectRatio="portrait"
      title="New this week"
      products={PRODUCTS.slice(0, 4)}
    />
  ),
};

const PRICE = (product: Product) => Number(product.price.amount.replace(/[^\d.]/g, ""));

/** The caller's side of it: the chosen order sorts the list, and an add button counts up. */
function Shop() {
  const [sort, setSort] = useState("featured");
  const [saved, setSaved] = useState<string[]>([]);
  const [added, setAdded] = useState(0);
  const products = [...PRODUCTS].sort((a, b) => {
    if (sort === "price-asc") return PRICE(a) - PRICE(b);
    if (sort === "price-desc") return PRICE(b) - PRICE(a);
    if (sort === "rating") return (b.rating?.value ?? 0) - (a.rating?.value ?? 0);
    return 0;
  });
  return (
    <ProductGrid
      data-testid="product-grid-shop"
      title="For the desk"
      products={products}
      addLabel="Add to cart"
      unavailableLabel="Sold out"
      onProductAdd={() => setAdded((count) => count + 1)}
      countLabel={`6 products, ${added} in your cart`}
      announceCount
      sort={SORT}
      sortValue={sort}
      onSortChange={setSort}
      toolbar={
        <Button intent="secondary" size="sm" icon="sliders-horizontal">
          Filters
        </Button>
      }
      productActions={(product) => {
        const on = saved.includes(product.id);
        return (
          <Button
            intent="secondary"
            size="sm"
            icon="heart"
            aria-label={`Save ${String(product.title)}`}
            aria-pressed={on}
            onClick={() =>
              setSaved((ids) => (on ? ids.filter((id) => id !== product.id) : [...ids, product.id]))
            }
          />
        );
      }}
    />
  );
}

/** With the toolbar slot and per-product actions, wired to state: sort it, add to it, save one. */
export const Interactive: Story = {
  render: () => <Shop />,
};

/** What an empty list shows: the `noProducts` slot, here an EmptyState. */
export const NoProducts: Story = {
  render: () => (
    <ProductGrid
      data-testid="product-grid-empty"
      title="For the desk"
      products={[]}
      countLabel="0 products"
      sort={SORT}
      defaultSortValue="featured"
      noProducts={
        <EmptyState
          size="sm"
          headingLevel={3}
          icon="search"
          title="Nothing matches"
          description="Try a wider price range, or clear the filters."
        />
      }
    />
  ),
};

/** An inverse band: the cards, tags and the toolbar follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <ProductGrid
      data-testid="product-grid-inverse"
      tone="inverse"
      title="You might also like"
      products={PRODUCTS.slice(0, 3)}
      addLabel="Add to cart"
      unavailableLabel="Sold out"
      countLabel="3 products"
      sort={SORT}
      defaultSortValue="featured"
    />
  ),
};
