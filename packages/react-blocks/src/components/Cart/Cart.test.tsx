// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, DirectionProvider } from "@ui-organized/react";
import type { BlockOrderSummaryData } from "@ui-organized/blocks-core";
import { Cart, type CartLine, type CartProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The quantity is a zag number input and the drawer a zag dialog, which find
// their parts by escaped id and measure them; jsdom has neither.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Zag writes a number input's text a frame after its value changes. */
const settle = () => act(async () => new Promise<void>((r) => setTimeout(r, 40)));

/** Type into a quantity field as a reader would: React hears the native input event. */
async function type(input: HTMLInputElement, text: string) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    input.focus();
    setValue.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await settle();
}

const line = (root: ParentNode, id: string) =>
  root.querySelector<HTMLElement>(`[data-cart-line="${id}"]`)!;
const quantity = (root: ParentNode, id: string) =>
  line(root, id).querySelector<HTMLInputElement>(".block-cart__quantity input")!;
const removeButton = (root: ParentNode, id: string) =>
  line(root, id).querySelector<HTMLButtonElement>(".block-cart__remove")!;
const popup = () => document.querySelector<HTMLElement>(".block-cart--drawer");

const LINES: CartLine[] = [
  {
    id: "basil",
    title: "Basil pod",
    href: "/pods/basil",
    description: "Pack of three",
    image: { src: "basil.jpg", alt: "", width: 160, height: 160 },
    price: { amount: "£4.00", compareAt: "£5.00", note: "each" },
    quantity: 2,
    total: "£8.00",
  },
  { id: "mint", title: "Mint pod", price: { amount: "£3.50" }, quantity: 1, maxQuantity: 5 },
  {
    id: "planter",
    title: <em>Planter</em>,
    titleText: "Planter, large",
    price: { amount: "£24.00" },
    quantity: 1,
    note: "Ships in 3 days",
  },
];

const SUMMARY: BlockOrderSummaryData = {
  rows: [
    { label: "Subtotal", value: "£35.50" },
    { label: "Shipping", value: "Free", detail: "Standard, 3 to 5 days" },
  ],
  total: { label: "Total", value: "£35.50" },
};

const BASE = {
  title: "Your cart",
  lines: LINES,
  checkoutLabel: "Checkout",
  empty: <p>Your cart is empty.</p>,
} satisfies Partial<CartProps>;

/** A router's link, as a caller would hand it to `renderLink`. */
function RouterLink({ to, children, ...rest }: { to: string; children?: React.ReactNode }) {
  return (
    <a data-router="" href={to} {...rest}>
      {children}
    </a>
  );
}

/** A caller that holds the cart: it removes the line the block names. */
function Held({ onRemoved, ...props }: Partial<CartProps> & { onRemoved?: (id: string) => void }) {
  const [lines, setLines] = useState(props.lines ?? LINES);
  return (
    <Cart
      {...BASE}
      variant="page"
      {...props}
      lines={lines}
      onLineRemove={(id) => {
        onRemoved?.(id);
        setLines((current) => current.filter((entry) => entry.id !== id));
      }}
    />
  );
}

describe("Cart, as a page", () => {
  it("renders a section named by its title, with a line per item", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <Cart
        {...BASE}
        ref={ref}
        variant="page"
        eyebrow="Step 1"
        description="Three items"
        summary={SUMMARY}
        className="mine"
        data-x="1"
      />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-cart block-cart--page mine",
    );
    expect(section.getAttribute("data-x")).toBe("1");
    const title = section.querySelector("h2.section-header__title span")!;
    expect(title.textContent).toBe("Your cart");
    expect(section.getAttribute("aria-labelledby")).toBe(title.id);
    expect(section.querySelector(".section-header__eyebrow")!.textContent).toBe("Step 1");

    const items = [...section.querySelectorAll(".block-cart__lines > li")];
    expect(items.map((item) => item.getAttribute("data-cart-line"))).toEqual([
      "basil",
      "mint",
      "planter",
    ]);
    // Line titles sit one level under the section's.
    expect(line(el, "mint").querySelector("h3.block-cart__title")!.textContent).toBe("Mint pod");
    expect(line(el, "basil").querySelector(".block-cart__description")!.textContent).toBe(
      "Pack of three",
    );
    expect(line(el, "planter").querySelector(".block-cart__note")!.textContent).toBe(
      "Ships in 3 days",
    );
  });

  it("follows the heading level, and takes a caller's own name", async () => {
    const { el } = await render(
      <Cart {...BASE} variant="page" headingLevel={1} aria-label="Basket" />,
    );
    expect(el.querySelector("h1.section-header__title")).not.toBeNull();
    expect(el.querySelector("h2.block-cart__title")).not.toBeNull();
    expect(el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("renders the caller's host, toned", async () => {
    const { el } = await render(
      <Cart {...BASE} variant="page" render={<div data-host="" />} tone="inverse" width="md" />,
    );
    const root = el.querySelector<HTMLElement>("[data-host]")!;
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.querySelector(".block-container--md")).not.toBeNull();
  });

  it("names each line's quantity field and remove button by the line's title", async () => {
    const { el } = await render(<Cart {...BASE} variant="page" />);
    const input = quantity(el, "basil");
    expect(el.querySelector(`label[for="${input.id}"]`)!.textContent).toBe("Quantity: Basil pod");
    expect(removeButton(el, "basil").getAttribute("aria-label")).toBe("Remove Basil pod");
    // A title that is a node is named by its `titleText`.
    const planter = quantity(el, "planter");
    expect(el.querySelector(`label[for="${planter.id}"]`)!.textContent).toBe(
      "Quantity: Planter, large",
    );
    expect(removeButton(el, "planter").getAttribute("aria-label")).toBe("Remove Planter, large");
  });

  it("reads a node title's own words when it has no titleText, and takes the caller's labels", async () => {
    const { el } = await render(
      <Cart
        {...BASE}
        variant="page"
        lines={[{ ...LINES[2]!, titleText: undefined }]}
        quantityLabel="Anzahl: {title}"
        removeLabel="{title} entfernen"
      />,
    );
    const input = quantity(el, "planter");
    expect(el.querySelector(`label[for="${input.id}"]`)!.textContent).toBe("Anzahl: Planter");
    expect(removeButton(el, "planter").getAttribute("aria-label")).toBe("Planter entfernen");
  });

  it("holds each quantity between 1 and the line's most", async () => {
    const { el } = await render(<Cart {...BASE} variant="page" />);
    expect(quantity(el, "basil").getAttribute("aria-valuemin")).toBe("1");
    expect(quantity(el, "basil").getAttribute("aria-valuemax")).toBe("99");
    expect(quantity(el, "mint").getAttribute("aria-valuemax")).toBe("5");
    expect(quantity(el, "basil").value).toBe("2");
  });

  it("shows the line's total in the money column, and the unit price beside it", async () => {
    const { el } = await render(<Cart {...BASE} variant="page" />);
    const basil = line(el, "basil");
    expect(basil.querySelector(".block-cart__money")!.textContent).toBe("£8.00");
    const unit = basil.querySelector(".block-cart__unit")!;
    expect(unit.tagName).toBe("P");
    expect(unit.className).toBe(
      "block-product__price block-product__price--sm block-cart__unit text-default-body-medium",
    );
    // A reduced price: the old one struck through, and each read in words
    // around the amount, which is written once.
    expect(unit.querySelector(".block-product__amount")!.innerHTML).toBe(
      '<span class="block-product__sr">Now </span>£4.00',
    );
    expect(unit.querySelector("s.block-product__compare")!.innerHTML).toBe(
      '<span class="block-product__sr">Was </span>£5.00',
    );
    expect(unit.querySelector(".block-product__note")!.textContent).toBe("each");

    // Without a total the money column holds the price, and there is no unit.
    const mint = line(el, "mint");
    expect(mint.querySelector(".block-cart__unit")).toBeNull();
    expect(mint.querySelector(".block-cart__money")!.textContent).toBe("£3.50");
    expect(mint.querySelector(".block-cart__money")!.className).toBe(
      "block-product__price block-product__price--sm block-cart__money text-emphasis-body-medium",
    );
    expect(basil.querySelector(".block-cart__money")!.className).toBe(
      "block-cart__money text-emphasis-body-medium",
    );
    expect(mint.querySelector(".block-cart__money s")).toBeNull();
    expect(mint.querySelector(".block-cart__money .block-product__sr")).toBeNull();
  });

  it("words a reduced price the caller's way", async () => {
    const { el } = await render(
      <Cart {...BASE} variant="page" compareAtLabel="Avant {price}" priceLabel="Soit {price}" />,
    );
    const unit = line(el, "basil").querySelector(".block-cart__unit")!;
    expect(unit.querySelector(".block-product__amount")!.textContent).toBe("Soit £4.00");
    expect(unit.querySelector("s")!.textContent).toBe("Avant £5.00");
    expect(
      [...unit.querySelectorAll(".block-product__sr")].map((node) => node.textContent),
    ).toEqual(["Soit ", "Avant "]);
  });

  it("draws a line's picture lazily, at its own size", async () => {
    const { el } = await render(<Cart {...BASE} variant="page" />);
    const img = line(el, "basil").querySelector("img.block-cart__image")!;
    expect(img.getAttribute("src")).toBe("basil.jpg");
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("width")).toBe("160");
    expect(img.getAttribute("height")).toBe("160");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(line(el, "mint").querySelector(".block-cart__media")).toBeNull();
  });

  it("links a line's title with an href, through renderLink when there is one", async () => {
    const { el, rerender } = await render(<Cart {...BASE} variant="page" />);
    const link = line(el, "basil").querySelector<HTMLAnchorElement>(".block-cart__title a")!;
    expect(link.getAttribute("href")).toBe("/pods/basil");
    expect(link.classList.contains("block-cart__link")).toBe(true);
    expect(line(el, "mint").querySelector(".block-cart__title a")).toBeNull();

    await rerender(
      <Cart
        {...BASE}
        variant="page"
        checkoutHref="/checkout"
        continueLabel="Keep shopping"
        continueHref="/shop"
        renderLink={(l) => (l.href ? <RouterLink to={l.href} /> : undefined)}
      />,
    );
    const routed = [...el.querySelectorAll<HTMLAnchorElement>("a[data-router]")];
    expect(routed.map((a) => a.getAttribute("href"))).toEqual([
      "/pods/basil",
      "/checkout",
      "/shop",
    ]);
  });

  it("draws the sums as a list, the total last and heavier", async () => {
    const { el } = await render(<Cart {...BASE} variant="page" summary={SUMMARY} />);
    const rows = [...el.querySelectorAll("dl.block-order-summary > div")];
    expect(rows.map((row) => row.querySelector("dd")!.textContent)).toEqual([
      "£35.50",
      "Free",
      "£35.50",
    ]);
    expect(rows[1]!.querySelector("dt")!.firstChild!.textContent).toBe("Shipping");
    expect(rows[1]!.querySelector(".block-order-summary__detail")!.textContent).toBe(
      "Standard, 3 to 5 days",
    );
    expect(rows.map((row) => row.classList.contains("block-order-summary__row--total"))).toEqual([
      false,
      false,
      true,
    ]);
  });

  it("has no sums without a summary, and the slots only when given", async () => {
    const { el, rerender } = await render(<Cart {...BASE} variant="page" />);
    expect(el.querySelector(".block-order-summary")).toBeNull();
    expect(el.querySelector(".block-cart__note-slot")).toBeNull();
    expect(el.querySelector(".block-cart__footer")).toBeNull();
    expect(el.querySelector(".block-cart__continue")).toBeNull();

    await rerender(
      <Cart
        {...BASE}
        variant="page"
        note={<p>Free shipping over £40</p>}
        footer={<p>Secure payment</p>}
      />,
    );
    const aside = el.querySelector(".block-cart__aside")!;
    expect([...aside.children].map((child) => child.className)).toEqual([
      "block-cart__note-slot",
      "block-cart__actions",
      "block-cart__footer",
    ]);
  });

  it("reports a new quantity by the line's id, and only one the line may take", async () => {
    const onLineQuantityChange = vi.fn();
    const { el } = await render(
      <Cart {...BASE} variant="page" onLineQuantityChange={onLineQuantityChange} />,
    );
    await type(quantity(el, "mint"), "4");
    expect(onLineQuantityChange).toHaveBeenLastCalledWith("mint", 4);
    onLineQuantityChange.mockClear();

    // Empty, zero and more than the line's most are not quantities to report.
    await type(quantity(el, "mint"), "");
    await type(quantity(el, "mint"), "0");
    await type(quantity(el, "mint"), "6");
    expect(onLineQuantityChange).not.toHaveBeenCalled();
    // Nor is the quantity the line already has.
    await type(quantity(el, "mint"), "1");
    expect(onLineQuantityChange).not.toHaveBeenCalled();
  });

  it("puts the line's own quantity back when focus leaves an empty field", async () => {
    const { el } = await render(<Cart {...BASE} variant="page" />);
    const input = quantity(el, "basil");
    await type(input, "");
    expect(input.value).toBe("");
    await act(async () => input.blur());
    await settle();
    expect(input.value).toBe("2");
  });

  it("follows the caller's quantity", async () => {
    const { el, rerender } = await render(<Cart {...BASE} variant="page" />);
    await rerender(
      <Cart
        {...BASE}
        variant="page"
        lines={LINES.map((entry) => (entry.id === "basil" ? { ...entry, quantity: 6 } : entry))}
      />,
    );
    await settle();
    expect(quantity(el, "basil").value).toBe("6");
  });

  it("moves focus to the next line's remove button once a line is gone", async () => {
    const onRemoved = vi.fn();
    const { el } = await render(<Held onRemoved={onRemoved} />);
    await act(async () => removeButton(el, "basil").click());
    expect(onRemoved).toHaveBeenCalledWith("basil");
    expect(el.querySelector('[data-cart-line="basil"]')).toBeNull();
    expect(document.activeElement).toBe(removeButton(el, "mint"));
  });

  it("moves focus to the previous line's when the last is removed", async () => {
    const { el } = await render(<Held />);
    await act(async () => removeButton(el, "planter").click());
    expect(document.activeElement).toBe(removeButton(el, "mint"));
  });

  it("moves focus to the empty state's first control when the only line is removed", async () => {
    const { el } = await render(
      <Held
        lines={[LINES[1]!]}
        empty={
          <>
            <p>Nothing here.</p>
            <a href="/shop">Browse the shop</a>
          </>
        }
      />,
    );
    await act(async () => removeButton(el, "mint").click());
    expect(el.querySelector(".block-cart__lines")).toBeNull();
    expect(document.activeElement).toBe(el.querySelector('.block-cart__empty a[href="/shop"]'));
  });

  it("moves focus to the empty region itself when it holds nothing to focus", async () => {
    const { el } = await render(<Held lines={[LINES[1]!]} />);
    await act(async () => removeButton(el, "mint").click());
    const region = el.querySelector<HTMLElement>(".block-cart__empty")!;
    expect(region.getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement).toBe(region);
  });

  it("leaves focus alone while the caller keeps the line", async () => {
    const onLineRemove = vi.fn();
    const { el, rerender } = await render(
      <Cart {...BASE} variant="page" onLineRemove={onLineRemove} />,
    );
    const button = removeButton(el, "basil");
    await act(async () => {
      button.focus();
      button.click();
    });
    expect(onLineRemove).toHaveBeenCalledWith("basil");
    await rerender(
      <Cart {...BASE} variant="page" lines={[...LINES]} onLineRemove={onLineRemove} />,
    );
    expect(document.activeElement).toBe(button);
  });

  it("shows the empty state alone when there are no lines", async () => {
    const { el } = await render(
      <Cart {...BASE} variant="page" lines={[]} summary={SUMMARY} note="Note" />,
    );
    expect(el.querySelector(".block-cart__empty")!.textContent).toBe("Your cart is empty.");
    expect(el.querySelector(".block-cart__main")).toBeNull();
    expect(el.querySelector(".block-cart__aside")).toBeNull();
    expect(el.querySelector(".block-cart__status")).not.toBeNull();
  });

  it("goes to checkout by a button or a link, and shows it loading", async () => {
    const onCheckout = vi.fn();
    const { el, rerender } = await render(
      <Cart {...BASE} variant="page" onCheckout={onCheckout} />,
    );
    const button = el.querySelector<HTMLButtonElement>("button.block-cart__checkout")!;
    expect(button.textContent).toBe("Checkout");
    await act(async () => button.click());
    expect(onCheckout).toHaveBeenCalledTimes(1);

    await rerender(<Cart {...BASE} variant="page" onCheckout={onCheckout} checkingOut />);
    expect(button.getAttribute("aria-busy")).toBe("true");

    await rerender(
      <Cart {...BASE} variant="page" checkoutHref="/checkout" onCheckout={onCheckout} />,
    );
    const link = el.querySelector<HTMLAnchorElement>("a.block-cart__checkout")!;
    expect(link.getAttribute("href")).toBe("/checkout");
    expect(link.classList.contains("btn--primary")).toBe(true);
    link.addEventListener("click", (event) => event.preventDefault());
    await act(async () => link.click());
    expect(onCheckout).toHaveBeenCalledTimes(2);
  });

  it("offers a way back to the shop when it has a label", async () => {
    const onContinue = vi.fn();
    const { el, rerender } = await render(
      <Cart {...BASE} variant="page" continueLabel="Keep shopping" onContinue={onContinue} />,
    );
    const button = el.querySelector<HTMLButtonElement>("button.block-cart__continue")!;
    expect(button.classList.contains("btn--secondary")).toBe(true);
    await act(async () => button.click());
    expect(onContinue).toHaveBeenCalledTimes(1);

    await rerender(
      <Cart {...BASE} variant="page" continueLabel="Keep shopping" continueHref="/shop" />,
    );
    expect(el.querySelector("a.block-cart__continue")!.getAttribute("href")).toBe("/shop");
  });

  it("says the caller's status in a polite region that is always there", async () => {
    const { el, rerender } = await render(<Cart {...BASE} variant="page" />);
    const status = el.querySelector(".block-cart__status")!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("");
    await rerender(<Cart {...BASE} variant="page" statusLabel="Basil pod removed" />);
    expect(el.querySelector(".block-cart__status")).toBe(status);
    expect(status.textContent).toBe("Basil pod removed");
  });

  it("renders the same under rtl, with the number fields told the direction", () => {
    const ui = <Cart {...BASE} variant="page" summary={SUMMARY} continueLabel="Keep shopping" />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".block-cart__quantity input")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const cases = [
      <Cart
        key="page"
        {...BASE}
        variant="page"
        summary={SUMMARY}
        continueLabel="Keep shopping"
        checkoutHref="/checkout"
        note={<p>Note</p>}
        footer={<p>Footer</p>}
        statusLabel="Ready"
      />,
      <Cart key="empty" {...BASE} variant="page" lines={[]} />,
      <Cart key="drawer" {...BASE} trigger={<Button>Cart</Button>} summary={SUMMARY} />,
    ];
    for (const ui of cases) {
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, String(ui.key)).not.toHaveBeenCalled();
      expect(document.activeElement, String(ui.key)).toBe(document.body);
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});

describe("Cart, as a drawer", () => {
  it("renders its trigger alone until it is opened", async () => {
    const onOpenChange = vi.fn();
    const { el } = await render(
      <Cart
        {...BASE}
        trigger={<Button intent="secondary">Cart</Button>}
        onOpenChange={onOpenChange}
      />,
    );
    const trigger = el.querySelector<HTMLButtonElement>("button")!;
    expect(trigger.textContent).toBe("Cart");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(popup()).toBeNull();
    expect(el.querySelector(".block-cart__lines")).toBeNull();

    await act(async () => trigger.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(popup()).not.toBeNull();
  });

  it("is the Sheet's popup, named by its title, holding the cart", async () => {
    const ref = createRef<HTMLElement>();
    await render(
      <Cart
        {...BASE}
        ref={ref}
        defaultOpen
        description="Three items"
        summary={SUMMARY}
        className="mine"
        data-x="1"
        tone="inverse"
      />,
    );
    const sheet = popup()!;
    expect(ref.current).toBe(sheet);
    expect(sheet.getAttribute("role")).toBe("dialog");
    for (const name of [
      "sheet__popup",
      "sheet__popup--end",
      "sheet__popup--md",
      "block-cart",
      "block-cart--drawer",
      "mine",
    ]) {
      expect(sheet.classList.contains(name), name).toBe(true);
    }
    expect(sheet.getAttribute("data-x")).toBe("1");
    // A drawer is not a section: it has no tone of its own.
    expect(sheet.hasAttribute("data-tone")).toBe(false);
    expect(sheet.classList.contains("block-section")).toBe(false);

    const title = sheet.querySelector("h2.dialog__title")!;
    expect(title.textContent).toBe("Your cart");
    expect(sheet.getAttribute("aria-labelledby")).toBe(title.id);
    expect(sheet.querySelector(".dialog__description")!.textContent).toBe("Three items");
    expect([...sheet.children].map((child) => child.className.split(" ")[0])).toEqual([
      "dialog__close",
      "block-cart__header",
      "block-cart__main",
      "block-cart__aside",
      "block-cart__status",
    ]);
    // Line titles sit under the Sheet's h2.
    expect(sheet.querySelectorAll("h3.block-cart__title")).toHaveLength(3);
    expect(sheet.querySelector(".section-header")).toBeNull();
  });

  it("opens and closes under the caller's control", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = await render(<Cart {...BASE} open={false} onOpenChange={onOpenChange} />);
    expect(popup()).toBeNull();
    await rerender(<Cart {...BASE} open onOpenChange={onOpenChange} />);
    expect(popup()).not.toBeNull();

    const close = popup()!.querySelector<HTMLButtonElement>(".dialog__close")!;
    await act(async () => close.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    // Still open: closing it is the caller's.
    expect(popup()).not.toBeNull();
    await rerender(<Cart {...BASE} open={false} onOpenChange={onOpenChange} />);
    expect(popup()).toBeNull();
  });

  it("closes when the way back to the shop is a button", async () => {
    const onContinue = vi.fn();
    const onOpenChange = vi.fn();
    await render(
      <Cart
        {...BASE}
        defaultOpen
        continueLabel="Keep shopping"
        onContinue={onContinue}
        onOpenChange={onOpenChange}
      />,
    );
    const button = popup()!.querySelector<HTMLButtonElement>(".block-cart__continue")!;
    await act(async () => button.click());
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(popup()).toBeNull();
  });

  it("moves focus after a removal, inside the Sheet", async () => {
    function HeldDrawer() {
      const [lines, setLines] = useState(LINES.slice(0, 2));
      return (
        <Cart
          {...BASE}
          defaultOpen
          lines={lines}
          onLineRemove={(id) => setLines((current) => current.filter((entry) => entry.id !== id))}
        />
      );
    }
    await render(<HeldDrawer />);
    await act(async () => removeButton(popup()!, "basil").click());
    expect(document.activeElement).toBe(removeButton(popup()!, "mint"));
    await act(async () => removeButton(popup()!, "mint").click());
    expect(document.activeElement).toBe(popup()!.querySelector(".block-cart__empty"));
    expect(popup()!.querySelector(".block-cart__aside")).toBeNull();
  });
});
