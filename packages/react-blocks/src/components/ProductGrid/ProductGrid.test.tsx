// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { ProductGrid, type Product } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Ark's rating group and select find their parts by escaped id and measure
// them; jsdom has neither CSS.escape nor ResizeObserver.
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

const PRODUCTS: Product[] = [
  {
    id: "basil",
    title: "Basil pod",
    href: "/shop/basil",
    description: "Seed pods",
    image: { src: "basil.jpg", alt: "", width: 800, height: 800 },
    price: { amount: "£24.00", compareAt: "£30.00" },
    rating: { value: 4.6, count: 128 },
    badges: [{ label: "Sale", variant: "error" }],
    stock: "Only 3 left",
  },
  {
    id: "mint",
    title: (
      <>
        Mint <em>pod</em>
      </>
    ),
    price: { amount: "£8.00" },
    unavailable: true,
  },
  { id: "lamp", title: "Grow lamp", href: "/shop/lamp", price: { amount: "£60.00" } },
];

const SORT = {
  label: "Sort by",
  options: [
    { value: "featured", label: "Featured" },
    { value: "price", label: "Price, low to high" },
  ],
};

const VARIANTS = ["grid", "list"] as const;

const cards = (el: Element) => [
  ...el.querySelectorAll("li.block-product-grid__item > article.block-product-card"),
];
const classes = (el: Element) => [...el.children].map((child) => child.className.split(" ")[0]);

/** Choose a Select option through the native control Ark keeps in step with it. */
async function choose(el: Element, value: string) {
  const select = el.querySelector<HTMLSelectElement>(".block-product-grid__sort select")!;
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

describe("ProductGrid", () => {
  it("renders a titled section over a grid of products, three across", async () => {
    const { el } = await render(
      <ProductGrid
        eyebrow="Shop"
        title="Seed pods"
        description="Drop one in and harvest in four weeks."
        products={PRODUCTS}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-product-grid block-product-grid--grid",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(section.querySelector(".section-header")!.className).toContain("section-header--lg");

    const layout = section.querySelector(".block-section__inner > .block-product-grid__layout")!;
    expect(classes(layout)).toEqual(["section-header", "block-product-grid__body"]);
    const body = layout.querySelector(".block-product-grid__body")!;
    // No count, toolbar or sort: no toolbar.
    expect(classes(body)).toEqual(["block-grid"]);
    const list = body.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-product-grid__list",
    );
    expect(cards(el)).toHaveLength(3);
    for (const card of cards(el)) {
      expect(card.classList.contains("block-product-card--stacked")).toBe(true);
      expect(card.classList.contains("block-product-card--aspect-square")).toBe(true);
      // One level below the section's title.
      expect(card.querySelector(".block-product-card__title")!.tagName).toBe("H3");
      expect(card.querySelector("button")).toBeNull();
    }
    expect(cards(el)[1]!.querySelector(".block-product-card__title")!.innerHTML).toBe(
      "Mint <em>pod</em>",
    );
  });

  it("gives each product of a list a row, in a plain list", async () => {
    const { el } = await render(
      <ProductGrid
        title="Shop"
        variant="list"
        columns={4}
        aspectRatio="landscape"
        products={PRODUCTS}
      />,
    );
    expect(el.querySelector("section")!.classList.contains("block-product-grid--list")).toBe(true);
    expect(el.querySelector("ul")!.className).toBe("block-product-grid__list");
    for (const card of cards(el)) {
      expect(card.classList.contains("block-product-card--row")).toBe(true);
      expect(card.classList.contains("block-product-card--aspect-landscape")).toBe(true);
    }
  });

  it("takes two or four columns", async () => {
    const { el, rerender } = await render(<ProductGrid columns={2} products={PRODUCTS} />);
    expect(el.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    await rerender(<ProductGrid columns={4} products={PRODUCTS} />);
    expect(el.querySelector("ul")!.classList.contains("block-grid--cols-4")).toBe(true);
  });

  it("puts the titles at the section's own level without a section title", async () => {
    const { el, rerender } = await render(
      <ProductGrid aria-label="Products" headingLevel={3} products={PRODUCTS} />,
    );
    const section = el.querySelector("section")!;
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".section-header")).toBeNull();
    expect(el.querySelector(".block-product-card__title")!.tagName).toBe("H3");
    await rerender(<ProductGrid title="Shop" headingLevel={6} products={PRODUCTS} />);
    expect(el.querySelector(".block-product-card__title")!.tagName).toBe("H6");
  });

  it("gives every card the add button and labels, and marks the one that is pending", async () => {
    const onProductAdd = vi.fn();
    const { el } = await render(
      <ProductGrid
        title="Shop"
        products={PRODUCTS}
        addLabel="Add to cart"
        unavailableLabel="Sold out"
        onProductAdd={onProductAdd}
        addingId="lamp"
        ratingLabel="{value} of {max}"
        reviewsLabel="{count} reviews"
        priceLabel="Now: {price}"
        compareAtLabel="Before: {price}"
      />,
    );
    const [basil, mint, lamp] = cards(el);
    const add = (card: Element) =>
      card.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(add(basil!).textContent).toBe("Add to cart");
    expect(add(basil!).hasAttribute("aria-busy")).toBe(false);
    expect(add(mint!).textContent).toBe("Sold out");
    expect(add(mint!).disabled).toBe(true);
    expect(add(lamp!).getAttribute("aria-busy")).toBe("true");

    await act(async () => add(basil!).click());
    await act(async () => add(lamp!).click());
    expect(onProductAdd).toHaveBeenCalledTimes(1);
    expect(onProductAdd).toHaveBeenCalledWith("basil");

    expect(
      [...basil!.querySelectorAll(".block-product__sr")].map((node) => node.textContent),
    ).toEqual(["4.6 of 5", "128 reviews", "Now: ", "Before: "]);
  });

  it("draws per-product actions beside the add button", async () => {
    const productActions = vi.fn((product: Product) =>
      product.id === "mint" ? null : <button type="button">Save {product.id}</button>,
    );
    const { el } = await render(
      <ProductGrid title="Shop" products={PRODUCTS} productActions={productActions} />,
    );
    expect(productActions).toHaveBeenCalledWith(PRODUCTS[0]);
    const [basil, mint] = cards(el);
    expect(basil!.querySelector(".block-product-card__extra > button")!.textContent).toBe(
      "Save basil",
    );
    expect(mint!.querySelector(".block-product-card__actions")).toBeNull();
  });

  it("makes the count a polite live region with announceCount, and announces a change", async () => {
    const { el, rerender } = await render(
      <ProductGrid title="Shop" products={PRODUCTS} countLabel="3 products" announceCount />,
    );
    const count = el.querySelector("p.block-product-grid__count")!;
    expect(count.getAttribute("role")).toBe("status");
    // In the page from the first render, so nothing is said then.
    expect(count.textContent).toBe("3 products");
    await rerender(
      <ProductGrid title="Shop" products={PRODUCTS} countLabel="2 products" announceCount />,
    );
    // The same element, so the change is announced.
    expect(el.querySelector(".block-product-grid__count")).toBe(count);
    expect(count.textContent).toBe("2 products");
    // Without a count there is no region to announce from.
    await rerender(<ProductGrid title="Shop" products={PRODUCTS} announceCount />);
    expect(el.querySelector("[role='status']")).toBeNull();
  });

  it("builds a toolbar from the count, the slot and the sort", async () => {
    const { el, rerender } = await render(
      <ProductGrid title="Shop" products={PRODUCTS} countLabel="3 products" />,
    );
    const body = el.querySelector(".block-product-grid__body")!;
    expect(classes(body)).toEqual(["block-product-grid__toolbar", "block-grid"]);
    const toolbar = body.querySelector(".block-product-grid__toolbar")!;
    expect(classes(toolbar)).toEqual(["block-product-grid__count"]);
    const count = toolbar.querySelector("p.block-product-grid__count")!;
    // Plain text unless asked: another block on the page may announce the result.
    expect(count.hasAttribute("role")).toBe(false);
    expect(el.querySelector("[role='status']")).toBeNull();
    expect(count.textContent).toBe("3 products");

    await rerender(
      <ProductGrid
        title="Shop"
        products={PRODUCTS}
        countLabel="2 products"
        toolbar={<button type="button">Filters</button>}
        sort={SORT}
        defaultSortValue="featured"
      />,
    );
    expect(el.querySelector(".block-product-grid__count")).toBe(count);
    expect(count.textContent).toBe("2 products");
    expect(classes(toolbar)).toEqual(["block-product-grid__count", "block-product-grid__tools"]);
    const tools = toolbar.querySelector(".block-product-grid__tools")!;
    expect(classes(tools)).toEqual([
      "block-product-grid__toolbar-slot",
      "block-product-grid__sort",
    ]);
    expect(tools.querySelector(".block-product-grid__toolbar-slot > button")!.textContent).toBe(
      "Filters",
    );

    await rerender(<ProductGrid title="Shop" products={PRODUCTS} sort={SORT} />);
    expect(classes(el.querySelector(".block-product-grid__toolbar")!)).toEqual([
      "block-product-grid__tools",
    ]);
    expect(classes(el.querySelector(".block-product-grid__tools")!)).toEqual([
      "block-product-grid__sort",
    ]);
  });

  it("names the sort Select, shows the chosen order and reports a change", async () => {
    const onSortChange = vi.fn();
    const { el, rerender } = await render(
      <ProductGrid
        title="Shop"
        products={PRODUCTS}
        sort={SORT}
        defaultSortValue="featured"
        onSortChange={onSortChange}
      />,
    );
    const field = el.querySelector(".block-product-grid__sort > .select-field")!;
    expect(field.className).toContain("select-field--sm");
    expect(field.querySelector(".field__label")!.textContent).toBe("Sort by");
    const trigger = field.querySelector(".select-field__trigger")!;
    expect(trigger.textContent).toBe("Featured");
    expect(
      [...field.querySelectorAll("select option")].map((o) => o.getAttribute("value")),
    ).toEqual(expect.arrayContaining(["featured", "price"]));

    // Uncontrolled: the block holds the choice and reports it.
    await choose(el, "price");
    expect(onSortChange).toHaveBeenCalledTimes(1);
    expect(onSortChange).toHaveBeenCalledWith("price");
    expect(trigger.textContent).toBe("Price, low to high");

    // Controlled: the caller's value shows.
    await rerender(
      <ProductGrid
        title="Shop"
        products={PRODUCTS}
        sort={SORT}
        sortValue="featured"
        onSortChange={onSortChange}
      />,
    );
    expect(el.querySelector(".select-field__trigger")!.textContent).toBe("Featured");
  });

  it("shows noProducts in place of an empty list, and a footer under either", async () => {
    const { el, rerender } = await render(
      <ProductGrid
        title="Shop"
        products={[]}
        countLabel="0 products"
        noProducts={<p>Nothing matches.</p>}
      />,
    );
    const body = el.querySelector(".block-product-grid__body")!;
    expect(body.querySelector("ul")).toBeNull();
    expect(classes(body)).toEqual(["block-product-grid__toolbar", "block-product-grid__empty"]);
    expect(body.querySelector(".block-product-grid__empty")!.textContent).toBe("Nothing matches.");
    expect(el.querySelector(".block-product-grid__footer")).toBeNull();

    await rerender(<ProductGrid title="Shop" products={[]} />);
    expect(el.querySelector(".block-product-grid__empty")).toBeNull();

    await rerender(
      <ProductGrid
        title="Shop"
        products={PRODUCTS}
        noProducts="None"
        footer={<button type="button">Load more</button>}
      />,
    );
    expect(el.querySelector(".block-product-grid__empty")).toBeNull();
    expect(classes(el.querySelector(".block-product-grid__layout")!)).toEqual([
      "section-header",
      "block-product-grid__body",
      "block-product-grid__footer",
    ]);
    expect(el.querySelector(".block-product-grid__footer > button")!.textContent).toBe("Load more");
  });

  it("takes render, a ref, a tone, renderLink and a product's own render", async () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    const own = vi.fn();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const { el } = await render(
      <ProductGrid
        ref={ref}
        render={<div />}
        tone="inverse"
        title="Shop"
        renderLink={renderLink}
        products={[
          PRODUCTS[0]!,
          {
            id: "own",
            title: "Own",
            price: { amount: "£1" },
            render: <button type="button" className="own" onClick={own} />,
            onClick,
          },
          PRODUCTS[1]!,
        ]}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("block-section--inverse")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");

    // renderLink is asked only for the product with no render of its own.
    expect(renderLink).toHaveBeenCalledTimes(1);
    expect(renderLink).toHaveBeenCalledWith(
      expect.objectContaining({ href: "/shop/basil", label: "Basil pod" }),
    );
    const [routed, owned, plain] = cards(el);
    expect(routed!.querySelector("button.router.block-product-card__link")).not.toBeNull();
    const link = owned!.querySelector<HTMLButtonElement>("button.own.block-product-card__link")!;
    await act(async () => link.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
    expect(plain!.querySelector("a")).toBeNull();
  });

  const full = (variant: (typeof VARIANTS)[number]) => (
    <ProductGrid
      variant={variant}
      title="Shop"
      products={PRODUCTS}
      addLabel="Add to cart"
      unavailableLabel="Sold out"
      countLabel="3 products"
      toolbar="Filters"
      sort={SORT}
      defaultSortValue="featured"
      footer="More"
    />
  );

  it("stamps the page's direction on its stars and its Select, and nothing else changes right to left", () => {
    for (const variant of VARIANTS) {
      const ltr = renderToStaticMarkup(full(variant));
      const rtl = renderToStaticMarkup(
        <DirectionProvider dir="rtl">{full(variant)}</DirectionProvider>,
      );
      expect(ltr).toContain('dir="ltr"');
      expect(rtl).not.toContain('dir="ltr"');
      expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"'), variant).toBe(ltr);
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of VARIANTS) {
      const ui = full(variant);
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, variant).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
