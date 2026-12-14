import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accordion, Button } from "@ui-organized/react";
import {
  ProductHeader,
  type ProductHeaderOption,
  type ProductHeaderSelection,
} from "@ui-organized/react-blocks";
import { GLAZE_COLORS, PLANTER_IMAGES, drawnPlanter, type GlazeName } from "../productHeaderImages";

const SIZE: ProductHeaderOption = {
  name: "size",
  label: "Size",
  values: [
    { value: "s", label: "Small" },
    { value: "m", label: "Medium" },
    { value: "l", label: "Large" },
    { value: "xl", label: "Extra large", disabled: true },
  ],
};

const GLAZE: ProductHeaderOption = {
  name: "glaze",
  label: "Glaze",
  type: "swatch",
  values: [
    { value: "moss", label: "Moss", color: GLAZE_COLORS.moss },
    { value: "clay", label: "Clay", color: GLAZE_COLORS.clay },
    { value: "slate", label: "Slate", color: GLAZE_COLORS.slate },
    { value: "sand", label: "Sand", color: GLAZE_COLORS.sand, disabled: true },
  ],
};

const SAUCER: ProductHeaderOption = {
  name: "saucer",
  label: "Saucer",
  type: "select",
  values: [
    { value: "none", label: "No saucer" },
    { value: "match", label: "Matching saucer" },
    { value: "cork", label: "Cork mat" },
  ],
};

const OPTIONS = [SIZE, GLAZE, SAUCER];

const PRICES: Record<string, string> = { s: "$24.00", m: "$32.00", l: "$44.00" };

const details = (
  <Accordion
    size="sm"
    headingLevel={2}
    defaultValue={["care"]}
    items={[
      {
        value: "care",
        title: "Care",
        content: "Wipe with a damp cloth. The glaze is frost proof to -10 degrees.",
      },
      {
        value: "delivery",
        title: "Delivery",
        content: "Packed in paper and sent within two working days.",
      },
      { value: "returns", title: "Returns", content: "Send it back within 30 days, unused." },
    ]}
  />
);

const meta: Meta<typeof ProductHeader> = {
  title: "Components/Blocks/ProductHeader",
  component: ProductHeader,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The top of a product's page: its pictures beside its price, options and add button.",
      },
    },
  },
  argTypes: {
    mediaPosition: { control: "inline-radio", options: ["start", "end"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof ProductHeader>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    mediaPosition: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Planters",
    title: "Ridge planter",
    description: "Thrown by hand, glazed twice, with a drainage hole and a plug for indoors.",
    images: PLANTER_IMAGES,
    price: { amount: "$32.00" },
    rating: { value: 4.6, count: 128 },
    badges: [{ label: "New", variant: "brand" }],
    stock: "In stock, sent within two days",
    options: OPTIONS,
    quantityLabel: "Quantity",
    addLabel: "Add to cart",
    unavailable: false,
    adding: false,
    showQuantity: true,
  },
};

/** The whole thing: a gallery with thumbnails, a rating, three kinds of option, a quantity and details. */
export const Default: Story = {
  render: () => (
    <ProductHeader
      data-testid="product-header"
      eyebrow="Planters"
      title="Ridge planter"
      description="Thrown by hand, glazed twice, with a drainage hole and a plug for indoors."
      images={PLANTER_IMAGES}
      price={{ amount: "$32.00" }}
      rating={{ value: 4.6, count: 128 }}
      ratingHref="#reviews"
      badges={[{ label: "New", variant: "brand" }]}
      stock="In stock, sent within two days"
      options={OPTIONS}
      defaultSelection={{ size: "m" }}
      quantityLabel="Quantity"
      addLabel="Add to cart"
      actions={
        <Button intent="secondary" size="lg">
          Buy now
        </Button>
      }
      details={details}
    />
  ),
};

/** A reduced price, read as "Now" and "Was", with the gallery at the end on a subtle band. */
export const Sale: Story = {
  render: () => (
    <ProductHeader
      data-testid="product-header-sale"
      tone="subtle"
      mediaPosition="end"
      title="Ridge planter"
      description="Last season's glazes, while they last."
      images={PLANTER_IMAGES.slice(0, 3)}
      price={{ amount: "$24.00", compareAt: "$32.00", note: "until Sunday" }}
      rating={{ value: 4.6, count: 128 }}
      badges={[
        { label: "Sale", variant: "error" },
        { label: "Seconds", variant: "neutral" },
      ]}
      stock="Only 3 left"
      options={[SIZE]}
      quantityLabel="Quantity"
      maxQuantity={3}
      addLabel="Add to cart"
    />
  ),
};

/** Out of stock: the options and the quantity are disabled, and the button says why. */
export const Unavailable: Story = {
  render: () => (
    <ProductHeader
      data-testid="product-header-unavailable"
      title="Ridge planter"
      images={PLANTER_IMAGES.slice(0, 1)}
      price={{ amount: "$32.00" }}
      stock="Back in May"
      options={[SIZE, GLAZE]}
      quantityLabel="Quantity"
      addLabel="Add to cart"
      unavailable
      unavailableLabel="Sold out"
      actions={
        <Button intent="secondary" size="lg">
          Tell me when it is back
        </Button>
      }
    />
  ),
};

/** No pictures, no options and no quantity: a title, a price and a button. */
export const Minimal: Story = {
  render: () => (
    <ProductHeader
      data-testid="product-header-minimal"
      width="sm"
      headingLevel={2}
      title="Gift card"
      description="Sent by email, to spend on anything."
      price={{ amount: "$50.00" }}
      showQuantity={false}
      addLabel="Add to cart"
    />
  ),
};

/**
 * The caller's side of it: the price and the pictures follow the selection,
 * and the add button shows its pending state while the request runs.
 */
export const Controlled: Story = {
  render: function ControlledProductHeader() {
    const [selection, setSelection] = useState<ProductHeaderSelection>({
      size: "s",
      glaze: "moss",
    });
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [added, setAdded] = useState("");
    const glaze = (selection.glaze ?? "moss") as GlazeName;
    return (
      <ProductHeader
        data-testid="product-header-controlled"
        title="Ridge planter"
        images={[1, 1.5, 0.7].map((scale, index) => ({
          src: drawnPlanter(glaze, scale),
          alt: `The planter in ${glaze}, picture ${index + 1}`,
          width: 1200,
          height: 1200,
        }))}
        price={{ amount: PRICES[selection.size ?? "s"] ?? "$24.00" }}
        options={[SIZE, GLAZE]}
        selection={selection}
        onSelectionChange={setSelection}
        quantity={quantity}
        onQuantityChange={setQuantity}
        quantityLabel="Quantity"
        addLabel="Add to cart"
        adding={adding}
        onAddToCart={(order) => {
          setAdding(true);
          setTimeout(() => {
            setAdding(false);
            setAdded(`Added ${order.quantity}: ${order.selection.size}, ${order.selection.glaze}`);
          }, 400);
        }}
        details={
          <p role="status" data-testid="added">
            {added}
          </p>
        }
      />
    );
  },
};

/** An inverse band: the gallery, the options and the button follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <ProductHeader
      data-testid="product-header-inverse"
      tone="inverse"
      title="Ridge planter"
      description="Thrown by hand, glazed twice."
      images={PLANTER_IMAGES.slice(0, 2)}
      price={{ amount: "$24.00", compareAt: "$32.00" }}
      rating={{ value: 4.6, count: 128 }}
      options={[SIZE, GLAZE]}
      quantityLabel="Quantity"
      addLabel="Add to cart"
    />
  ),
};
