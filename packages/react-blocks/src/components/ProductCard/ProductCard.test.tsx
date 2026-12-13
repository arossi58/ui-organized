// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { ProductCard, type Product } from "../../index.js";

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

const FULL: Product = {
  id: "basil",
  title: "Basil pod",
  href: "/shop/basil",
  description: "Seed pods",
  image: { src: "basil.jpg", alt: "", width: 800, height: 800 },
  price: { amount: "£24.00", compareAt: "£30.00", note: "for nine" },
  rating: { value: 4.6, count: 128 },
  badges: [{ label: "Sale", variant: "error" }, { label: "New" }],
  stock: "Only 3 left",
};

const PLAIN: Product = { id: "mint", title: "Mint pod", price: { amount: "£8.00" } };

const classes = (el: Element) => [...el.children].map((child) => child.className.split(" ")[0]);
const sr = (el: Element) =>
  [...el.querySelectorAll(":scope > .block-product-card__sr")].map((node) => node.textContent);

describe("ProductCard", () => {
  it("draws a product as an article: image, badges, title, description, rating, price, stock", async () => {
    const { el } = await render(<ProductCard product={FULL} />);
    const article = el.firstElementChild!;
    expect(article.tagName).toBe("ARTICLE");
    expect(article.className).toBe(
      "block-product-card block-product-card--stacked block-product-card--aspect-square block-product-card--linked block-product-card--media",
    );
    const card = article.firstElementChild!;
    expect(card.className).toBe("card card--default card--padding-none block-product-card__card");
    expect([...card.children].map((child) => child.className)).toEqual([
      "block-product-card__media",
      "block-product-card__body",
    ]);

    const image = card.querySelector<HTMLImageElement>(".block-product-card__media > img")!;
    expect(image.className).toBe("block-product-card__image");
    expect(image.getAttribute("src")).toBe("basil.jpg");
    expect(image.getAttribute("alt")).toBe("");
    expect(image.getAttribute("width")).toBe("800");
    expect(image.getAttribute("height")).toBe("800");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(image.getAttribute("decoding")).toBe("async");

    const body = card.querySelector(".block-product-card__body")!;
    expect(classes(body)).toEqual([
      "block-product-card__badges",
      "block-product-card__title",
      "block-product-card__description",
      "block-product-card__rating",
      "block-product-card__price",
      "block-product-card__stock",
    ]);
    const tags = [...body.querySelectorAll("ul.block-product-card__badges > li > .tag")];
    expect(tags.map((tag) => tag.textContent)).toEqual(["Sale", "New"]);
    expect(tags[0]!.className).toContain("tag--error");
    expect(tags[0]!.className).toContain("tag--sm");
    expect(tags[1]!.className).toContain("tag--neutral");

    const heading = body.querySelector(".block-product-card__title")!;
    expect(heading.tagName).toBe("H3");
    expect(heading.className).toBe("block-product-card__title text-strong-body-large");
    expect(heading.id).not.toBe("");
    expect(body.querySelector("p.block-product-card__description")!.textContent).toBe("Seed pods");
    expect(body.querySelector("p.block-product-card__stock")!.textContent).toBe("Only 3 left");
  });

  it("shows the stars as a picture, and says the rating and its count once, in words", async () => {
    const { el } = await render(<ProductCard product={FULL} />);
    const rating = el.querySelector(".block-product-card__rating")!;
    expect(classes(rating)).toEqual([
      "block-product-card__stars",
      "block-product-card__sr",
      "block-product-card__reviews",
      "block-product-card__sr",
    ]);
    const stars = rating.querySelector(".block-product-card__stars")!;
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert")).toBe(true);
    const group = stars.querySelector(".rating-group")!;
    expect(group.className).toContain("rating-group--sm");
    expect(group.querySelectorAll(".rating-group__item")).toHaveLength(5);
    // 4.6 fills four and a half.
    expect(group.querySelectorAll(".rating-group__item[data-highlighted]")).toHaveLength(5);
    expect(group.querySelectorAll(".rating-group__item[data-half]")).toHaveLength(1);
    expect(sr(rating)).toEqual(["4.6 out of 5 stars", "Reviews: 128"]);
    const count = rating.querySelector(".block-product-card__reviews")!;
    expect(count.getAttribute("aria-hidden")).toBe("true");
    expect(count.textContent).toBe("128");
  });

  it("takes its own words for the rating, and leaves the count out without one", async () => {
    const { el } = await render(
      <ProductCard
        product={{ ...PLAIN, rating: { value: 7.26, max: 10 } }}
        ratingLabel="{value} sur {max}"
        reviewsLabel="{count} avis"
      />,
    );
    const rating = el.querySelector(".block-product-card__rating")!;
    expect(rating.querySelectorAll(".rating-group__item")).toHaveLength(10);
    expect(sr(rating)).toEqual(["7.3 sur 10"]);
    expect(rating.querySelector(".block-product-card__reviews")).toBeNull();
  });

  it("reads a reduced price as now and was, and a plain price bare", async () => {
    const { el, rerender } = await render(<ProductCard product={FULL} />);
    const price = el.querySelector("p.block-product-card__price")!;
    expect([...price.children].map((child) => `${child.tagName}.${child.className}`)).toEqual([
      "SPAN.block-product-card__amount text-strong-body-large",
      "S.block-product-card__compare text-default-body-medium",
      "SPAN.block-product-card__note text-default-body-small",
    ]);
    expect(price.querySelector(".block-product-card__amount")!.innerHTML).toBe(
      '<span class="block-product-card__sr">Now </span>£24.00',
    );
    expect(price.querySelector("s")!.innerHTML).toBe(
      '<span class="block-product-card__sr">Was </span>£30.00',
    );
    expect(price.textContent).toBe("Now £24.00Was £30.00for nine");

    // The words can go either side of the amount.
    await rerender(
      <ProductCard
        product={FULL}
        priceLabel="{price} maintenant"
        compareAtLabel="au lieu de {price},"
      />,
    );
    expect(price.querySelector(".block-product-card__amount")!.innerHTML).toBe(
      '£24.00<span class="block-product-card__sr"> maintenant</span>',
    );
    expect(price.querySelector("s")!.innerHTML).toBe(
      '<span class="block-product-card__sr">au lieu de </span>£30.00<span class="block-product-card__sr">,</span>',
    );

    await rerender(<ProductCard product={PLAIN} />);
    const bare = el.querySelector("p.block-product-card__price")!;
    expect(bare.innerHTML).toBe(
      '<span class="block-product-card__amount text-strong-body-large">£8.00</span>',
    );
  });

  it("makes a product with an href one link, its title, and leaves another plain", async () => {
    const { el, rerender } = await render(<ProductCard product={FULL} />);
    const links = el.querySelectorAll("a");
    expect(links).toHaveLength(1);
    const link = links[0]!;
    expect(link.parentElement!.classList.contains("block-product-card__title")).toBe(true);
    expect(link.getAttribute("href")).toBe("/shop/basil");
    expect(link.textContent).toBe("Basil pod");
    expect(link.classList.contains("block-product-card__link")).toBe(true);
    expect(link.classList.contains("btn--link-neutral")).toBe(true);
    expect(link.hasAttribute("data-block-link")).toBe(true);

    await rerender(
      <ProductCard
        product={{
          ...PLAIN,
          title: (
            <>
              Mint <em>pod</em>
            </>
          ),
        }}
      />,
    );
    const article = el.firstElementChild!;
    expect(article.className).toBe(
      "block-product-card block-product-card--stacked block-product-card--aspect-square",
    );
    expect(article.querySelector("a")).toBeNull();
    expect(article.querySelector(".block-product-card__title")!.innerHTML).toBe(
      "Mint <em>pod</em>",
    );
    // Nothing but a title and a price.
    expect(article.querySelector(".block-product-card__media")).toBeNull();
    expect(classes(article.querySelector(".block-product-card__body")!)).toEqual([
      "block-product-card__title",
      "block-product-card__price",
    ]);
  });

  it("has no actions row without an addLabel or actions", async () => {
    const { el, rerender } = await render(<ProductCard product={FULL} onProductAdd={() => {}} />);
    expect(el.querySelector(".block-product-card__actions")).toBeNull();
    expect(el.querySelector("button")).toBeNull();

    await rerender(<ProductCard product={FULL} actions={<button type="button">Save</button>} />);
    const row = el.querySelector(".block-product-card__actions")!;
    expect(classes(row)).toEqual(["block-product-card__extra"]);
    expect(row.querySelector(".block-product-card__extra > button")!.textContent).toBe("Save");
  });

  it("reports the product's id from its add button, which the title describes", async () => {
    const onProductAdd = vi.fn();
    const { el } = await render(
      <ProductCard
        product={FULL}
        addLabel="Add to cart"
        unavailableLabel="Sold out"
        onProductAdd={onProductAdd}
        actions={<button type="button">Save</button>}
      />,
    );
    const row = el.querySelector(".block-product-card__body > .block-product-card__actions")!;
    expect(row).toBe(el.querySelector(".block-product-card__body")!.lastElementChild);
    expect([...row.children].map((child) => child.tagName)).toEqual(["BUTTON", "DIV"]);
    const add = row.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(add.textContent).toBe("Add to cart");
    expect(add.type).toBe("button");
    expect(add.disabled).toBe(false);
    expect(add.classList.contains("btn--primary")).toBe(true);
    expect(add.classList.contains("btn--sm")).toBe(true);
    expect(add.getAttribute("aria-describedby")).toBe(
      el.querySelector(".block-product-card__title")!.id,
    );
    await act(async () => add.click());
    expect(onProductAdd).toHaveBeenCalledTimes(1);
    expect(onProductAdd).toHaveBeenCalledWith("basil");
  });

  it("shows the add button as pending while adding, and swallows its clicks", async () => {
    const onProductAdd = vi.fn();
    const { el } = await render(
      <ProductCard product={FULL} addLabel="Add to cart" adding onProductAdd={onProductAdd} />,
    );
    const add = el.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(add.getAttribute("aria-busy")).toBe("true");
    expect(add.getAttribute("aria-disabled")).toBe("true");
    expect(add.disabled).toBe(false);
    expect(add.querySelector(".spinner")).not.toBeNull();
    await act(async () => add.click());
    expect(onProductAdd).not.toHaveBeenCalled();
  });

  it("disables the add button of an unavailable product, with its own label", async () => {
    const onProductAdd = vi.fn();
    const sold = { ...FULL, unavailable: true };
    const { el, rerender } = await render(
      <ProductCard
        product={sold}
        addLabel="Add to cart"
        unavailableLabel="Sold out"
        adding
        onProductAdd={onProductAdd}
      />,
    );
    const add = el.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(add.textContent).toBe("Sold out");
    expect(add.disabled).toBe(true);
    expect(add.classList.contains("btn--secondary")).toBe(true);
    expect(add.hasAttribute("aria-busy")).toBe(false);
    expect(add.getAttribute("aria-describedby")).toBe(
      el.querySelector(".block-product-card__title")!.id,
    );
    await act(async () => add.click());
    expect(onProductAdd).not.toHaveBeenCalled();

    // Without its own label, the disabled button keeps the add label.
    await rerender(<ProductCard product={sold} addLabel="Add to cart" />);
    const kept = el.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(kept.textContent).toBe("Add to cart");
    expect(kept.disabled).toBe(true);
  });

  it("takes a layout, an aspect ratio and a heading level", async () => {
    const { el } = await render(
      <ProductCard product={FULL} layout="row" aspectRatio="portrait" headingLevel={2} />,
    );
    const article = el.firstElementChild!;
    expect(article.classList.contains("block-product-card--row")).toBe(true);
    expect(article.classList.contains("block-product-card--aspect-portrait")).toBe(true);
    expect(article.querySelector(".block-product-card__title")!.tagName).toBe("H2");
  });

  it("takes render, a ref, a class, renderLink and a product's own render", async () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    const own = vi.fn();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const { el, rerender } = await render(
      <ProductCard
        ref={ref}
        render={<li className="mine" />}
        className="extra"
        data-product="basil"
        product={FULL}
        renderLink={renderLink}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("LI");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("block-product-card")).toBe(true);
    expect(root.classList.contains("extra")).toBe(true);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.getAttribute("data-product")).toBe("basil");
    expect(renderLink).toHaveBeenCalledWith(
      expect.objectContaining({ id: "basil", href: "/shop/basil", label: "Basil pod" }),
    );
    expect(root.querySelector("button.router.block-product-card__link")).not.toBeNull();

    renderLink.mockClear();
    await rerender(
      <ProductCard
        product={{
          ...PLAIN,
          render: <button type="button" className="own" onClick={own} />,
          onClick,
        }}
        renderLink={renderLink}
      />,
    );
    expect(renderLink).not.toHaveBeenCalled();
    const article = el.firstElementChild!;
    expect(article.classList.contains("block-product-card--linked")).toBe(true);
    const link = article.querySelector<HTMLButtonElement>("button.own.block-product-card__link")!;
    await act(async () => link.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("stamps the page's direction on its stars, and nothing else changes right to left", () => {
    for (const layout of ["stacked", "row"] as const) {
      const ui = (
        <ProductCard layout={layout} product={FULL} addLabel="Add to cart" actions="More" />
      );
      const ltr = renderToStaticMarkup(ui);
      const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
      expect(ltr).toContain('dir="ltr"');
      expect(rtl).not.toContain('dir="ltr"');
      expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"'), layout).toBe(ltr);
    }
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const product of [FULL, PLAIN, { ...FULL, unavailable: true }]) {
      for (const layout of ["stacked", "row"] as const) {
        const ui = (
          <ProductCard
            layout={layout}
            product={product}
            addLabel="Add to cart"
            unavailableLabel="Sold out"
            actions={<button type="button">Save</button>}
          />
        );
        host = document.createElement("div");
        host.innerHTML = renderToString(ui);
        document.body.appendChild(host);
        const errors = vi.spyOn(console, "error").mockImplementation(() => {});
        let root: ReturnType<typeof hydrateRoot> | undefined;
        await act(async () => {
          root = hydrateRoot(host, ui);
        });
        expect(errors, `${product.id} ${layout}`).not.toHaveBeenCalled();
        errors.mockRestore();
        await act(async () => root!.unmount());
        host.remove();
      }
    }
  });
});
