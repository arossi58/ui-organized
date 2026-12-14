import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { Grid, ProductCard, Section } from "@ui-organized/react-blocks";
import { PRODUCTS } from "../productData";

const [LAMP, NOTEBOOK, , THROW] = PRODUCTS as [
  (typeof PRODUCTS)[number],
  (typeof PRODUCTS)[number],
  (typeof PRODUCTS)[number],
  (typeof PRODUCTS)[number],
];

const meta: Meta<typeof ProductCard> = {
  title: "Components/Blocks/ProductCard",
  component: ProductCard,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "One product as a card: its image, price and rating, with an add button.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["stacked", "row"] },
    aspectRatio: { control: "inline-radio", options: ["square", "landscape", "portrait"] },
    headingLevel: { control: "inline-radio", options: [1, 2, 3, 4, 5, 6] },
    adding: { control: "boolean" },
  },
};

export default meta;
type Story = StoryObj<typeof ProductCard>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "stacked",
    aspectRatio: "square",
    headingLevel: 3,
    adding: false,
    product: LAMP,
    addLabel: "Add to cart",
    unavailableLabel: "Sold out",
  },
  render: (args) => (
    <Section width="sm">
      <ProductCard {...args} />
    </Section>
  ),
};

/** Three cards in a Grid: a reduced price, a plain one, and one that is sold out. */
export const Default: Story = {
  render: () => (
    <Section data-testid="product-card" aria-label="Products">
      <Grid columns={3}>
        {[LAMP, NOTEBOOK, THROW].map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            addLabel="Add to cart"
            unavailableLabel="Sold out"
          />
        ))}
      </Grid>
    </Section>
  ),
};

/** A row: the image at the card's start, at every width. */
export const Row: Story = {
  render: () => (
    <Section data-testid="product-card-row" width="sm" tone="subtle" aria-label="Product">
      <ProductCard
        layout="row"
        aspectRatio="landscape"
        product={LAMP}
        addLabel="Add to cart"
        unavailableLabel="Sold out"
      />
    </Section>
  ),
};

/** The actions slot beside the add button, and the button pending while a request runs. */
export const Actions: Story = {
  render: () => (
    <Section data-testid="product-card-actions" width="md" aria-label="Products">
      <Grid columns={2}>
        <ProductCard
          product={LAMP}
          addLabel="Add to cart"
          actions={
            <Button intent="secondary" size="sm" icon="heart" aria-label="Save Arc desk lamp" />
          }
        />
        <ProductCard
          product={NOTEBOOK}
          aspectRatio="square"
          addLabel="Add to cart"
          adding
          actions={
            <Button intent="secondary" size="sm" icon="heart" aria-label="Save Dot grid notebook" />
          }
        />
      </Grid>
    </Section>
  ),
};

/** A card is whatever its product has: no image, no rating, no link, no button. */
export const TextOnly: Story = {
  render: () => (
    <Section data-testid="product-card-text" width="sm" aria-label="Products">
      <Grid columns={2}>
        <ProductCard
          product={{
            id: "gift-card",
            title: "Gift card",
            description: "Sent by email",
            price: { amount: "$25.00", note: "and up" },
            badges: [{ label: "Digital" }],
          }}
        />
        <ProductCard
          product={{ id: "refill", title: "Candle refill", price: { amount: "$12.00" } }}
        />
      </Grid>
    </Section>
  ),
};

/** On an inverse band: the card, its tags and its price follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Section data-testid="product-card-inverse" tone="inverse" aria-label="Products">
      <Grid columns={3}>
        {[LAMP, NOTEBOOK, THROW].map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            addLabel="Add to cart"
            unavailableLabel="Sold out"
          />
        ))}
      </Grid>
    </Section>
  ),
};
