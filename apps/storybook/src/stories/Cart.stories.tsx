import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import { Cart, type CartLine, type CartProps } from "@ui-organized/react-blocks";
import { drawnPicture, type SceneName } from "../galleryImages";

/**
 * A cart as a caller holds one: prices as numbers, and a formatter. The block
 * is handed the text, and never the numbers.
 */
interface Item {
  id: string;
  name: string;
  detail: string;
  scene: SceneName;
  price: number;
  was?: number;
  quantity: number;
  max?: number;
  note?: string;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const ITEMS: Item[] = [
  {
    id: "meadow",
    name: "Meadow print",
    detail: "A3, unframed",
    scene: "meadow",
    price: 24,
    was: 30,
    quantity: 2,
  },
  {
    id: "coast",
    name: "Coast print",
    detail: "A2, oak frame",
    scene: "coast",
    price: 68,
    quantity: 1,
    max: 3,
  },
  {
    id: "dusk",
    name: "Dusk postcard set",
    detail: "Pack of eight",
    scene: "dusk",
    price: 12,
    quantity: 1,
    note: "Ships in 3 days",
  },
];

const picture = (item: Item) => ({
  src: drawnPicture(item.scene, 240, 240),
  alt: "",
  width: 240,
  height: 240,
});

/** A line with its total worked out, which is the caller's sum to do. */
const toLine = (item: Item): CartLine => ({
  id: item.id,
  title: item.name,
  href: `#${item.id}`,
  description: item.detail,
  image: picture(item),
  price: {
    amount: money.format(item.price),
    compareAt: item.was != null ? money.format(item.was) : undefined,
    note: "each",
  },
  quantity: item.quantity,
  maxQuantity: item.max,
  total: money.format(item.price * item.quantity),
  note: item.note,
});

/** The same line without a total: the money column shows the unit price. */
const toUnitLine = (item: Item): CartLine => {
  const { total: _total, ...line } = toLine(item);
  return { ...line, price: { ...line.price, note: undefined } };
};

const summaryOf = (items: Item[]): CartProps["summary"] => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal >= 100 ? 0 : 6.95;
  return {
    rows: [
      { label: "Subtotal", value: money.format(subtotal) },
      {
        label: "Shipping",
        value: shipping === 0 ? "Free" : money.format(shipping),
        detail: "Standard, 3 to 5 days",
      },
    ],
    total: { label: "Total", value: money.format(subtotal + shipping) },
  };
};

const empty = (
  <EmptyState
    size="sm"
    title="Your cart is empty"
    description="Prints you add will wait for you here."
    actions={
      <Button intent="secondary" size="sm">
        Browse the prints
      </Button>
    }
  />
);

const footer = <p>Free returns within 30 days. Prices include tax.</p>;

/**
 * What a caller does with the block's reports, played in state: it sets the
 * quantity, drops the line, redoes the sums, and says what happened.
 */
function Held({ items: initial = ITEMS, ...props }: Partial<CartProps> & { items?: Item[] }) {
  const [items, setItems] = useState(initial);
  const [status, setStatus] = useState<string>();
  return (
    <Cart
      title="Your cart"
      checkoutLabel="Checkout"
      continueLabel="Keep shopping"
      empty={empty}
      footer={footer}
      {...props}
      lines={items.map(toLine)}
      summary={summaryOf(items)}
      statusLabel={status}
      onLineQuantityChange={(id, quantity) => {
        setItems((current) =>
          current.map((item) => (item.id === id ? { ...item, quantity } : item)),
        );
        const item = items.find((entry) => entry.id === id);
        if (item) setStatus(`${item.name}: quantity ${quantity}`);
      }}
      onLineRemove={(id) => {
        const item = items.find((entry) => entry.id === id);
        setItems((current) => current.filter((entry) => entry.id !== id));
        if (item) setStatus(`${item.name} removed`);
      }}
    />
  );
}

const meta: Meta<typeof Cart> = {
  title: "Components/Blocks/Cart",
  component: Cart,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The lines of an order with their quantities, over its sums and the way to pay, in a drawer or on a page.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["drawer", "page"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Cart>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "page",
    tone: "default",
    padding: "md",
    width: "lg",
    title: "Your cart",
    description: "Three items",
    lines: ITEMS.map(toLine),
    summary: summaryOf(ITEMS),
    checkoutLabel: "Checkout",
    continueLabel: "Keep shopping",
    checkingOut: false,
    empty,
    footer,
  },
};

/** A page of its own. Change a quantity or remove a line: the story redoes the sums, as a caller does. */
export const Default: Story = {
  render: () => <Held data-testid="cart" variant="page" description="Three items" />,
};

/** Without a `total` on a line, the money column shows the unit price, a reduced one struck through. */
export const UnitPrices: Story = {
  render: () => (
    <Cart
      data-testid="cart-unit"
      variant="page"
      tone="subtle"
      title="Your cart"
      lines={ITEMS.map(toUnitLine)}
      summary={summaryOf(ITEMS)}
      checkoutLabel="Checkout"
      empty={empty}
    />
  ),
};

/** A `note` over the sums and a `footer` under the buttons, with the checkout button a link. */
export const WithNote: Story = {
  render: () => (
    <Held
      data-testid="cart-note"
      variant="page"
      items={ITEMS.slice(0, 2)}
      checkoutHref="#checkout"
      continueHref="#shop"
      note={<p>Spend $100 or more and shipping is free.</p>}
    />
  ),
};

/** No lines: the `empty` slot alone, with no sums and no buttons. */
export const Empty: Story = {
  render: () => (
    <Cart
      data-testid="cart-empty"
      variant="page"
      title="Your cart"
      lines={[]}
      checkoutLabel="Checkout"
      empty={empty}
    />
  ),
};

/** An inverse band: the fields, the buttons and the sums follow the section's tone. */
export const Inverse: Story = {
  render: () => <Held data-testid="cart-inverse" variant="page" tone="inverse" />,
};

/**
 * `drawer`, the default: the cart in a Sheet behind the caller's button. There
 * is no story of it open: the docs draw every story at once, and one that
 * opened on load would take the page's focus.
 */
export const Drawer: Story = {
  render: () => (
    <div style={{ padding: "2rem" }}>
      <Held
        description="Three items"
        trigger={<Button intent="secondary">Open cart</Button>}
        checkoutLabel="Checkout"
      />
    </div>
  ),
};
