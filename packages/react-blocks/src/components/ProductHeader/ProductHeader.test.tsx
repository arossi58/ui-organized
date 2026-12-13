// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import {
  ProductHeader,
  type ProductHeaderAddToCart,
  type ProductHeaderOption,
  type ProductHeaderProps,
  type ProductHeaderSelection,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The button options are a zag segment group and the gallery a zag carousel:
// jsdom has neither CSS.escape nor the observers they measure with.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
globalThis.ResizeObserver ??= Observer as unknown as typeof ResizeObserver;
globalThis.IntersectionObserver ??= Observer as unknown as typeof IntersectionObserver;
Element.prototype.scrollTo ??= () => {};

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

const IMAGES = [
  { src: "/one.jpg", alt: "The planter on a shelf", width: 1200, height: 1200 },
  { src: "/two.jpg", alt: "The planter close up", width: 1200, height: 1200 },
  { src: "/three.jpg", alt: "The glaze", width: 1200, height: 1200 },
];

const SIZE: ProductHeaderOption = {
  name: "size",
  label: "Size",
  values: [
    { value: "s", label: "Small", disabled: true },
    { value: "m", label: "Medium" },
    { value: "l", label: "Large" },
  ],
};
const GLAZE: ProductHeaderOption = {
  name: "glaze",
  label: "Glaze",
  type: "swatch",
  values: [
    { value: "moss", label: "Moss", color: "#6f8f6a" },
    { value: "clay", label: "Clay", color: "#b9714f" },
    { value: "sand", label: "Sand", color: "#c9a86a", disabled: true },
  ],
};
const SAUCER: ProductHeaderOption = {
  name: "saucer",
  label: "Saucer",
  type: "select",
  values: [
    { value: "none", label: "No saucer" },
    { value: "cork", label: "Cork mat" },
  ],
};

const BASE = {
  title: "Ridge planter",
  price: { amount: "£24.00" },
  quantityLabel: "Quantity",
  addLabel: "Add to cart",
} as const;

const text = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

/** Pick a segment by its text, as a click on its label does. */
async function pick(el: Element, label: string) {
  const segment = [...el.querySelectorAll<HTMLElement>(".segmented__item")].find(
    (item) => item.textContent === label,
  );
  if (!segment) throw new Error(`no segment "${label}"`);
  const radio = segment.querySelector<HTMLInputElement>("input")!;
  await act(async () => radio.focus());
  await act(async () => radio.click());
}

/** Submit the buy box as Enter in the quantity field, or the button, does. */
async function submit(el: Element) {
  const form = el.querySelector<HTMLFormElement>("form.block-product-header__buy")!;
  const event = new Event("submit", { bubbles: true, cancelable: true });
  await act(async () => {
    form.dispatchEvent(event);
  });
  return event;
}

describe("ProductHeader", () => {
  it("renders a section named by its title, an h1 by default", async () => {
    const { el } = await render(
      <ProductHeader {...BASE} eyebrow="Planters" description="Thrown by hand." />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toContain("block-section");
    expect(root.className).toContain("block-product-header--media-start");
    const title = document.getElementById(root.getAttribute("aria-labelledby")!)!;
    expect(title.textContent).toBe("Ridge planter");
    expect(title.closest("h1")).not.toBeNull();
    expect(root.querySelector(".section-header--lg")).not.toBeNull();
    expect(text(root.querySelector(".section-header__eyebrow"))).toBe("Planters");
    // No pictures, so no media column.
    expect(root.querySelector(".block-product-header__media")).toBeNull();
  });

  it("takes a heading level, a media position, and a name of the caller's", async () => {
    const { el } = await render(
      <ProductHeader {...BASE} headingLevel={2} mediaPosition="end" aria-label="Product" />,
    );
    const root = el.firstElementChild!;
    expect(root.className).toContain("block-product-header--media-end");
    expect(root.getAttribute("aria-label")).toBe("Product");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector("h2")!.textContent).toBe("Ridge planter");
  });

  it("shows one picture alone, with no carousel", async () => {
    const { el } = await render(<ProductHeader {...BASE} images={IMAGES.slice(0, 1)} />);
    const media = el.querySelector(".block-product-header__media")!;
    expect(media.querySelector("[data-scope='carousel']")).toBeNull();
    expect(media.querySelector(".block-product-header__thumbs")).toBeNull();
    const img = media.querySelector("img.block-product-header__image")!;
    expect(img.getAttribute("src")).toBe("/one.jpg");
    expect(img.getAttribute("alt")).toBe("The planter on a shelf");
    expect(img.getAttribute("width")).toBe("1200");
    expect(img.getAttribute("height")).toBe("1200");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
  });

  it("shows several pictures in a named carousel, with a thumbnail each", async () => {
    const { el } = await render(<ProductHeader {...BASE} images={IMAGES} />);
    const carousel = el.querySelector(".block-product-header__carousel")!;
    expect(carousel.getAttribute("aria-label")).toBe("Product images");
    expect(carousel.querySelectorAll("img.block-product-header__image")).toHaveLength(3);
    // The thumbnails stand in for the carousel's dots.
    expect(carousel.querySelector(".carousel__indicators")).toBeNull();
    const thumbs = [...el.querySelectorAll(".block-product-header__thumb-button")];
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-label"))).toEqual([
      "Show image 1 of 3",
      "Show image 2 of 3",
      "Show image 3 of 3",
    ]);
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-current"))).toEqual(["true", null, null]);
    expect(thumbs.every((thumb) => thumb.getAttribute("type") === "button")).toBe(true);
    expect(thumbs[0]!.querySelector("img")!.getAttribute("alt")).toBe("");
  });

  // A pressed thumbnail moving the gallery is the interaction spec's to show
  // (blocks-product-header.spec.ts): with no layout to measure, the Carousel
  // here has one snap point, and sometimes reports its page back as the first.
  it("names the gallery and its thumbnails, the first one shown", async () => {
    const { el } = await render(
      <ProductHeader
        {...BASE}
        images={IMAGES}
        galleryLabel="Pictures"
        imageLabel="Picture {index}"
      />,
    );
    expect(el.querySelector(".block-product-header__carousel")!.getAttribute("aria-label")).toBe(
      "Pictures",
    );
    const thumbs = [...el.querySelectorAll<HTMLElement>(".block-product-header__thumb-button")];
    expect(thumbs[2]!.getAttribute("aria-label")).toBe("Picture 3");
    expect(thumbs.map((thumb) => thumb.getAttribute("aria-current"))).toEqual(["true", null, null]);
  });

  it("shows a plain price as it is given", async () => {
    const { el } = await render(<ProductHeader {...BASE} price={{ amount: "£24.00" }} />);
    const price = el.querySelector("p.block-product__price")!;
    expect(price.innerHTML).toBe('<span class="block-product__amount">£24.00</span>');
    expect(price.className).toBe("block-product__price block-product__price--lg");
  });

  it("reads a reduced price in words, and strikes the old one through", async () => {
    const { el } = await render(
      <ProductHeader {...BASE} price={{ amount: "£24.00", compareAt: "£30.00", note: "each" }} />,
    );
    const price = el.querySelector(".block-product__price")!;
    expect([...price.children].map((child) => `${child.tagName}.${child.className}`)).toEqual([
      "SPAN.block-product__amount",
      "S.block-product__compare",
      "SPAN.block-product__note",
    ]);
    // The hidden words sit around each amount, which is written once.
    expect(price.querySelector(".block-product__amount")!.innerHTML).toBe(
      '<span class="block-product__sr">Now </span>£24.00',
    );
    expect(price.querySelector("s.block-product__compare")!.innerHTML).toBe(
      '<span class="block-product__sr">Was </span>£30.00',
    );
    expect(text(price)).toBe("Now £24.00Was £30.00each");
    expect(text(price.querySelector(".block-product__note"))).toBe("each");
  });

  it("takes the price's words from the caller", async () => {
    const { el } = await render(
      <ProductHeader
        {...BASE}
        price={{ amount: "24 €", compareAt: "30 €" }}
        priceLabel="Jetzt {price}"
        compareAtLabel="Vorher {price}"
      />,
    );
    const price = el.querySelector(".block-product__price")!;
    const said = [...price.querySelectorAll(".block-product__sr")];
    expect(said.map(text)).toEqual(["Jetzt", "Vorher"]);
    expect(text(price.querySelector(".block-product__amount"))).toBe("Jetzt 24 €");
    expect(text(price.querySelector("s"))).toBe("Vorher 30 €");
  });

  it("draws the rating as stars that are a picture, and says it once in words", async () => {
    const { el } = await render(<ProductHeader {...BASE} rating={{ value: 4.6, count: 128 }} />);
    const rating = el.querySelector("div.block-product__rating")!;
    const stars = rating.querySelector(".block-product__stars")!;
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert")).toBe(true);
    expect(stars.querySelectorAll(".rating-group__item")).toHaveLength(5);
    const said = [...rating.querySelectorAll(".block-product__sr")].map(text);
    expect(said).toEqual(["4.6 out of 5 stars", "Reviews: 128"]);
    expect(rating.className).toBe("block-product__rating block-product__rating--md");
    const count = rating.querySelector(".block-product__reviews")!;
    expect(count.textContent).toBe("128");
    expect(count.getAttribute("aria-hidden")).toBe("true");
  });

  it("leaves the count out when there is none, and takes another scale and other words", async () => {
    const { el } = await render(
      <ProductHeader
        {...BASE}
        rating={{ value: 8.44, max: 10 }}
        ratingLabel="{value} von {max}"
        reviewsLabel="{count} Bewertungen"
      />,
    );
    const rating = el.querySelector(".block-product__rating")!;
    expect(rating.querySelectorAll(".rating-group__item")).toHaveLength(10);
    // The words hold the value to one decimal.
    expect([...rating.querySelectorAll(".block-product__sr")].map(text)).toEqual(["8.4 von 10"]);
    expect(rating.querySelector(".block-product__reviews")).toBeNull();
  });

  it("makes the rating a link with ratingHref, through renderLink when given", async () => {
    const { el, rerender } = await render(
      <ProductHeader {...BASE} rating={{ value: 4, count: 2 }} ratingHref="#reviews" />,
    );
    const link = el.querySelector("a.block-product__rating")!;
    expect(link.getAttribute("href")).toBe("#reviews");
    expect(text(link)).toContain("4 out of 5 stars");

    await rerender(
      <ProductHeader
        {...BASE}
        rating={{ value: 4, count: 2 }}
        ratingHref="#reviews"
        // eslint-disable-next-line jsx-a11y/anchor-has-content -- the block passes the children
        renderLink={(l) => <a href={`/app${l.href}`} data-router="" />}
      />,
    );
    const routed = el.querySelector(".block-product__rating")!;
    expect(routed.getAttribute("href")).toBe("/app#reviews");
    expect(routed.hasAttribute("data-router")).toBe(true);
  });

  it("draws badges as Tags in a list, and the stock line", async () => {
    const { el } = await render(
      <ProductHeader
        {...BASE}
        badges={[{ label: "New", variant: "brand" }, { label: "Seconds" }]}
        stock="Only 3 left"
      />,
    );
    const badges = [...el.querySelectorAll("ul.block-product-header__badges > li .tag")];
    expect(badges.map(text)).toEqual(["New", "Seconds"]);
    expect(badges[0]!.className).toContain("tag--brand");
    expect(badges[1]!.className).toContain("tag--neutral");
    expect(text(el.querySelector("p.block-product-header__stock"))).toBe("Only 3 left");
  });

  it("draws each kind of option, defaulting to the first value that isn't disabled", async () => {
    const { el } = await render(<ProductHeader {...BASE} options={[SIZE, GLAZE, SAUCER]} />);
    const options = [...el.querySelectorAll(".block-product-header__option")];
    expect(options.map((option) => option.className.split("--")[1])).toEqual([
      "button",
      "swatch",
      "select",
    ]);

    // Buttons: a SegmentedControl named by the option, its label for the eye only.
    const segmented = options[0]!.querySelector(".segmented")!;
    expect(segmented.getAttribute("aria-label")).toBe("Size");
    expect(
      options[0]!.querySelector(".block-product-header__option-label")!.getAttribute("aria-hidden"),
    ).toBe("true");
    const checked = options[0]!.querySelector<HTMLInputElement>("input:checked")!;
    expect(checked.value).toBe("m");
    expect(options[0]!.querySelector<HTMLInputElement>("input[value='s']")!.disabled).toBe(true);

    // Swatches: native radios in a group named by the label, each named by its own.
    const group = options[1]!.querySelector("[role='radiogroup']")!;
    expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
      "Glaze",
    );
    const radios = [...group.querySelectorAll<HTMLInputElement>("input[type='radio']")];
    expect(radios.map((radio) => radio.name)).toEqual(["glaze", "glaze", "glaze"]);
    expect(radios.map((radio) => radio.checked)).toEqual([true, false, false]);
    expect(radios[2]!.disabled).toBe(true);
    expect(
      [...group.querySelectorAll("label")].map((label) =>
        text(label.querySelector(".block-product__sr")),
      ),
    ).toEqual(["Moss", "Clay", "Sand"]);
    const chip = group.querySelector<HTMLElement>(".block-product-header__swatch-chip")!;
    expect(chip.getAttribute("aria-hidden")).toBe("true");
    expect(chip.style.getPropertyValue("--block-product-header-swatch")).toBe("#6f8f6a");
    expect(text(options[1]!.querySelector(".block-product-header__option-value"))).toBe("Moss");

    // A Select with its own label.
    expect(text(options[2]!.querySelector(".field__label, label"))).toBe("Saucer");
  });

  it("reports the whole selection when an option changes, and holds it", async () => {
    const onSelectionChange = vi.fn();
    const { el } = await render(
      <ProductHeader {...BASE} options={[SIZE, GLAZE]} onSelectionChange={onSelectionChange} />,
    );
    await pick(el, "Large");
    expect(onSelectionChange).toHaveBeenLastCalledWith({ size: "l", glaze: "moss" });

    const clay = el.querySelector<HTMLInputElement>("input[type='radio'][value='clay']")!;
    await act(async () => clay.click());
    expect(onSelectionChange).toHaveBeenLastCalledWith({ size: "l", glaze: "clay" });
    expect(onSelectionChange).toHaveBeenCalledTimes(2);
    expect(clay.checked).toBe(true);
    expect(text(el.querySelector(".block-product-header__option-value"))).toBe("Clay");
  });

  it("starts from defaultSelection, filling in what it leaves out", async () => {
    const onAddToCart = vi.fn();
    const { el } = await render(
      <ProductHeader
        {...BASE}
        options={[SIZE, GLAZE]}
        defaultSelection={{ glaze: "clay" }}
        onAddToCart={onAddToCart}
      />,
    );
    await submit(el);
    expect(onAddToCart).toHaveBeenCalledWith({
      selection: { size: "m", glaze: "clay" },
      quantity: 1,
    });
  });

  it("follows a controlled selection, and changes nothing by itself", async () => {
    const onSelectionChange = vi.fn();
    const ui = (selection: ProductHeaderSelection) => (
      <ProductHeader
        {...BASE}
        options={[SIZE, GLAZE]}
        selection={selection}
        onSelectionChange={onSelectionChange}
      />
    );
    const { el, rerender } = await render(ui({ size: "l", glaze: "moss" }));
    const clay = el.querySelector<HTMLInputElement>("input[type='radio'][value='clay']")!;
    await act(async () => clay.click());
    expect(onSelectionChange).toHaveBeenCalledWith({ size: "l", glaze: "clay" });
    expect(clay.checked).toBe(false);
    await rerender(ui({ size: "l", glaze: "clay" }));
    expect(clay.checked).toBe(true);
  });

  it("is a form: submitting reports the selection and the quantity, and never navigates", async () => {
    const onAddToCart = vi.fn<(order: ProductHeaderAddToCart) => void>();
    const { el } = await render(
      <ProductHeader {...BASE} options={[SIZE]} defaultQuantity={3} onAddToCart={onAddToCart} />,
    );
    const add = el.querySelector<HTMLButtonElement>("button.block-product-header__add")!;
    expect(add.type).toBe("submit");
    expect(add.textContent).toBe("Add to cart");
    expect(add.closest("form")).toBe(el.querySelector(".block-product-header__buy"));
    const event = await submit(el);
    expect(event.defaultPrevented).toBe(true);
    expect(onAddToCart).toHaveBeenCalledWith({ selection: { size: "m" }, quantity: 3 });
  });

  it("names the quantity field, and holds it between 1 and maxQuantity", async () => {
    const onAddToCart = vi.fn();
    const { el } = await render(
      <ProductHeader {...BASE} defaultQuantity={12} maxQuantity={5} onAddToCart={onAddToCart} />,
    );
    const field = el.querySelector(".block-product-header__quantity")!;
    expect(text(field.querySelector("label"))).toBe("Quantity");
    const input = field.querySelector<HTMLInputElement>("input")!;
    expect(input.value).toBe("5");
    await submit(el);
    expect(onAddToCart).toHaveBeenCalledWith({ selection: {}, quantity: 5 });
  });

  it("reports a stepped quantity", async () => {
    const onQuantityChange = vi.fn();
    const { el } = await render(<ProductHeader {...BASE} onQuantityChange={onQuantityChange} />);
    const up = el.querySelector<HTMLButtonElement>("button[aria-label='Increase']")!;
    await act(async () => {
      up.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
      up.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, cancelable: true }));
    });
    expect(onQuantityChange).toHaveBeenLastCalledWith(2);
  });

  it("hides the quantity with showQuantity off, and adds one", async () => {
    const onAddToCart = vi.fn();
    const { el } = await render(
      <ProductHeader
        title="Gift card"
        price={{ amount: "£50.00" }}
        addLabel="Add to cart"
        showQuantity={false}
        onAddToCart={onAddToCart}
      />,
    );
    expect(el.querySelector(".block-product-header__quantity")).toBeNull();
    await submit(el);
    expect(onAddToCart).toHaveBeenCalledWith({ selection: {}, quantity: 1 });
  });

  it("types `unavailable` as a boolean worked out from the stock, and asks for its label", () => {
    // Checked by `typecheck`: an unused `@ts-expect-error` fails it.
    const stock = Number("0");
    const soldOut: boolean = stock === 0;
    expectTypeOf({
      ...BASE,
      unavailable: soldOut,
      unavailableLabel: "Sold out",
    }).toMatchTypeOf<ProductHeaderProps>();
    expectTypeOf({ ...BASE, unavailable: false as const }).toMatchTypeOf<ProductHeaderProps>();
    expectTypeOf({ ...BASE }).toMatchTypeOf<ProductHeaderProps>();

    const elements = [
      <ProductHeader {...BASE} unavailable={soldOut} unavailableLabel="Sold out" />,
      <ProductHeader {...BASE} unavailable unavailableLabel="Sold out" />,
      <ProductHeader {...BASE} unavailable={false} />,
      // @ts-expect-error -- out of stock, with nothing for the button to say
      <ProductHeader {...BASE} unavailable />,
      // @ts-expect-error -- it may be out of stock, with nothing for the button to say
      <ProductHeader {...BASE} unavailable={soldOut} />,
    ];
    expect(elements).toHaveLength(5);
  });

  it("disables the buy box when unavailable, says why, and adds nothing", async () => {
    const onAddToCart = vi.fn();
    const { el } = await render(
      <ProductHeader
        {...BASE}
        options={[SIZE, GLAZE]}
        unavailable
        unavailableLabel="Sold out"
        onAddToCart={onAddToCart}
      />,
    );
    const add = el.querySelector<HTMLButtonElement>(".block-product-header__add")!;
    expect(add.textContent).toBe("Sold out");
    expect(add.disabled).toBe(true);
    expect(
      [...el.querySelectorAll<HTMLInputElement>(".block-product-header__swatch-input")].every(
        (radio) => radio.disabled,
      ),
    ).toBe(true);
    expect(
      el.querySelector<HTMLInputElement>(".block-product-header__quantity input")!.disabled,
    ).toBe(true);
    await submit(el);
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("shows the add button pending while adding, and adds nothing more", async () => {
    const onAddToCart = vi.fn();
    const { el } = await render(<ProductHeader {...BASE} adding onAddToCart={onAddToCart} />);
    const add = el.querySelector(".block-product-header__add")!;
    expect(add.getAttribute("aria-busy")).toBe("true");
    expect(add.hasAttribute("data-loading")).toBe(true);
    await submit(el);
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("places the actions beside the add button, the details under the buy box, and children last", async () => {
    const { el } = await render(
      <ProductHeader
        {...BASE}
        actions={<button id="buy-now">Buy now</button>}
        details={<p id="details">Ships in two days</p>}
      >
        <p id="more">More</p>
      </ProductHeader>,
    );
    expect(el.querySelector(".block-product-header__actions > #buy-now")).not.toBeNull();
    expect(
      el.querySelector(".block-product-header__buy + .block-product-header__details > #details"),
    ).not.toBeNull();
    expect(
      el.querySelector(".block-product-header__layout + .block-product-header__extra > #more"),
    ).not.toBeNull();
  });

  it("forwards its ref, takes render and className, and hands tone on", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <ProductHeader {...BASE} ref={ref} render={<div />} className="mine" tone="inverse" />,
    );
    const root = el.firstElementChild!;
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("DIV");
    expect(root.className).toContain("mine");
    expect(root.getAttribute("data-tone")).toBe("inverse");
  });

  it("changes nothing but the direction stamps under rtl", () => {
    const ui = (
      <ProductHeader
        {...BASE}
        images={IMAGES}
        price={{ amount: "£24.00", compareAt: "£30.00" }}
        rating={{ value: 4.6, count: 128 }}
        options={[SIZE, GLAZE, SAUCER]}
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl).toContain('dir="rtl"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <ProductHeader
        {...BASE}
        eyebrow="Planters"
        images={IMAGES}
        price={{ amount: "£24.00", compareAt: "£30.00" }}
        rating={{ value: 4.6, count: 128 }}
        ratingHref="#reviews"
        badges={[{ label: "New" }]}
        stock="Only 3 left"
        options={[SIZE, GLAZE, SAUCER]}
        details="Ships in two days"
      />
    );
    host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.appendChild(host);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      const root = hydrateRoot(host, ui);
      unmount = () => root.unmount();
    });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
