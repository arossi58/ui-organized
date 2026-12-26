// Wave 4's commerce blocks (ProductCard, ProductGrid, ProductHeader,
// CategoryFilters, Cart and Checkout) in jsdom. Each imports the library's
// components, which a jsdom suite can't server-render (BLOCKS.md, "Ports"), so
// the hydration check renders them on the server in a child Node process
// (ssr-render.fixture.mjs, through Vite's ssrLoadModule) and hydrates that.
import { execFileSync } from "node:child_process";
import {
  createRawSnippet,
  flushSync,
  hydrate,
  mount,
  tick,
  unmount,
  type Component,
  type Snippet,
} from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  Cart,
  CategoryFilters,
  Checkout,
  ProductCard,
  ProductGrid,
  ProductHeader,
} from "./index.js";
import CommerceCart from "./CommerceCart.fixture.svelte";
import CommerceBound from "./CommerceBound.fixture.svelte";
import CommerceHeld from "./CommerceHeld.fixture.svelte";
import CommerceLinkOverride from "./CommerceLinkOverride.fixture.svelte";
import type {
  BlockOrderSummaryData,
  CartLine,
  CategoryFiltersGroup,
  CheckoutLine,
  CheckoutSection,
  Product,
  ProductGridProduct,
  ProductGridSort,
  ProductHeaderImage,
  ProductHeaderOption,
} from "./types.js";

beforeAll(() => {
  // jsdom lays nothing out and has no ResizeObserver; the library measures with one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  Element.prototype.scrollTo ??= function () {};
  Element.prototype.scrollIntoView ??= function () {};
  (globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
    escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
  };
});

/** Ark mounts a portal and settles some machines after the render that asks. */
async function settle() {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

/**
 * Lets a frame pass. zag writes a NumberField's text a frame after its value
 * settles (`syncInputElement`), and Svelte, as React, leaves the box to it, so
 * a quantity that goes back to its value on leaving shows it then.
 */
function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
}

/** Presses a control as a pointer does: focus, then click. */
function press(el: Element) {
  (el as HTMLElement).focus();
  (el as HTMLElement).click();
  flushSync();
}

function type(input: HTMLInputElement, value: string) {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(async () => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  document.body.innerHTML = "";
  // zag measures a frame after a change, unmounted or not, and Svelte warns
  // when that reads a destroyed component's state. Let the frame pass here.
  if (!vi.isFakeTimers()) {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function render<Props extends Record<string, any>>(
  component: Component<Props>,
  props: Props,
): HTMLElement {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(component, { target, props });
  flushSync();
  return target.firstElementChild as HTMLElement;
}

const markup = (html: string): Snippet => createRawSnippet(() => ({ render: () => html }));
const slot = (name: string): Snippet => markup(`<div data-slot="${name}">${name}</div>`);
const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const part = (scope: string, name: string) => `[data-scope="${scope}"][data-part="${name}"]`;
const childClasses = (el: Element | null | undefined) =>
  [...(el?.children ?? [])].map((child) => child.className.split(" ")[0]);
const layoutOf = (root: Element) => root.querySelector(":scope > .block-section__inner > *")!;
const strip = (html: string) => html.replace(/<!--[\s\S]*?-->/g, "");
const slotted = (root: ParentNode, name: string) => root.querySelector(`[data-slot="${name}"]`);

/** The title's `<span id>`, inside the SectionHeader heading at `level`. */
function expectNamedByTitle(root: Element, title: string, level = 2) {
  const span = root.querySelector(`.section-header--lg h${level}.section-header__title > span`)!;
  expect(span.textContent).toBe(title);
  expect(span.id).not.toBe("");
  expect(root.getAttribute("aria-labelledby")).toBe(span.id);
}

const sheet = () => document.querySelector<HTMLElement>(part("dialog", "content"));

// ── Data ────────────────────────────────────────────────────────────────────

const image = (name: string) => ({ src: `/${name}.png`, alt: name, width: 400, height: 400 });

const LAMP: Product = {
  id: "lamp",
  title: "Arc lamp",
  href: "#lamp",
  description: "Lighting",
  image: image("lamp"),
  price: { amount: "$80.00", compareAt: "$100.00", note: "each" },
  rating: { value: 4.6, count: 128 },
  badges: [{ label: "Sale", variant: "error" }, { label: "Last few" }],
  stock: "3 left",
};
const STOOL: Product = { id: "stool", title: "Oak stool", price: { amount: "$45.00" } };
const VASE: Product = {
  id: "vase",
  title: "Clay vase",
  price: { amount: "$30.00" },
  unavailable: true,
};
const PRODUCTS: Product[] = [LAMP, STOOL, VASE];
const SORT: ProductGridSort = {
  label: "Sort by",
  options: [
    { value: "new", label: "Newest" },
    { value: "price", label: "Price" },
  ],
};

const IMAGES: ProductHeaderImage[] = [image("front"), image("side"), image("back")];
const OPTIONS: ProductHeaderOption[] = [
  {
    name: "size",
    label: "Size",
    values: [
      { value: "a3", label: "A3" },
      { value: "a2", label: "A2" },
      { value: "a1", label: "A1", disabled: true },
    ],
  },
  {
    name: "colour",
    label: "Colour",
    type: "swatch",
    values: [
      { value: "sand", label: "Sand", color: "#e8d9c5" },
      { value: "moss", label: "Moss", color: "#5d7052" },
    ],
  },
  {
    name: "frame",
    label: "Frame",
    type: "select",
    values: [
      { value: "none", label: "No frame" },
      { value: "oak", label: "Oak" },
    ],
  },
];

/** A range's label is "$" then the `{value}` placeholder: written apart, so neither reads as a template's. */
const DOLLAR = "$";
const GROUPS: CategoryFiltersGroup[] = [
  {
    id: "topic",
    label: "Topic",
    type: "checkbox",
    options: [
      { value: "coast", label: "Coast", count: 4 },
      { value: "meadow", label: "Meadow" },
      { value: "dusk", label: "Dusk", disabled: true },
    ],
  },
  {
    id: "rating",
    label: "Rating",
    type: "radio",
    options: [
      { value: "4", label: "4 and up" },
      { value: "3", label: "3 and up" },
    ],
  },
  {
    id: "price",
    label: "Price",
    type: "range",
    min: 0,
    max: 100,
    step: 10,
    valueLabel: `${DOLLAR}{value}`,
  },
];

const LINES: CartLine[] = [
  {
    id: "meadow",
    title: "Meadow print",
    href: "#meadow",
    description: "A3, unframed",
    image: image("meadow"),
    price: { amount: "$24.00", compareAt: "$30.00", note: "each" },
    quantity: 2,
    total: "$48.00",
    note: "Ships in 3 days",
  },
  { id: "coast", title: "Coast print", price: { amount: "$68.00" }, quantity: 1, maxQuantity: 3 },
  { id: "dusk", title: "Dusk postcards", price: { amount: "$12.00" }, quantity: 1 },
];
const SUMMARY: BlockOrderSummaryData = {
  rows: [
    { label: "Subtotal", value: "$128.00" },
    { label: "Shipping", value: "Free", detail: "3 to 5 days" },
  ],
  total: { label: "Total", value: "$128.00" },
};

const ORDER: CheckoutLine[] = [
  {
    id: "meadow",
    title: "Meadow print",
    href: "#meadow",
    description: "A3",
    image: image("meadow"),
    price: { amount: "$24.00" },
    quantity: 2,
    total: "$48.00",
    note: "Ships in 3 days",
  },
  {
    id: "coast",
    title: "Coast print",
    price: { amount: "$68.00", compareAt: "$80.00" },
    quantity: 1,
  },
];
const SECTIONS: CheckoutSection[] = [
  {
    id: "contact",
    title: "Contact",
    description: "We send your receipt here.",
    fields: [
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
      { name: "first", label: "First name", width: "half" },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    name: "delivery",
    required: true,
    choices: [
      { value: "standard", label: "Standard", description: "3 to 5 days", price: "Free" },
      { value: "express", label: "Express", price: "$9.00" },
      { value: "drone", label: "Drone", disabled: true },
    ],
  },
  { id: "payment", title: "Payment", content: "card" },
];
const CHECKOUT = {
  sections: SECTIONS,
  lines: ORDER,
  summary: SUMMARY,
  summaryTitle: "Order summary",
  submitLabel: "Pay now",
};

const classNames = (el: Element | null | undefined) => [...(el?.classList ?? [])];
const field = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-checkout-field="${name}"]`)!;
const input = (root: ParentNode, name: string) =>
  field(root, name).querySelector<HTMLInputElement>(".field__control")!;
const radio = (root: ParentNode, value: string) =>
  root.querySelector<HTMLInputElement>(`input[type="radio"][value="${value}"]`)!;
const submitForm = (root: ParentNode) => {
  root
    .querySelector("form")!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  flushSync();
};
// ── ProductCard ─────────────────────────────────────────────────────────────

describe("ProductCard", () => {
  it("renders an article holding a Card, the title as a heading, and the price", () => {
    const root = render(ProductCard, { product: STOOL });
    expect(root.tagName).toBe("ARTICLE");
    expect(classNames(root)).toEqual([
      "block-product-card",
      "block-product-card--stacked",
      "block-product-card--aspect-square",
    ]);
    const card = root.querySelector(":scope > .card.card--padding-none.block-product-card__card")!;
    expect(childClasses(card)).toEqual(["block-product-card__body"]);
    const title = card.querySelector("h3.block-product-card__title.text-strong-body-large")!;
    expect(title.id).not.toBe("");
    expect(text(title)).toBe("Oak stool");
    expect(title.querySelector("a")).toBeNull();
    expect(childClasses(card.querySelector(".block-product-card__body"))).toEqual([
      "block-product-card__title",
      "block-product__price",
    ]);
    const price = card.querySelector("p.block-product__price.block-product__price--md")!;
    expect(price.innerHTML.replace(/<!--.*?-->/g, "").trim()).toBe(
      '<span class="block-product__amount">$45.00</span>',
    );
  });

  it("draws everything a product carries, in order", () => {
    const root = render(ProductCard, { product: LAMP, addLabel: "Add", actions: slot("actions") });
    expect(classNames(root)).toEqual(
      expect.arrayContaining(["block-product-card--linked", "block-product-card--media"]),
    );
    expect(childClasses(root.querySelector(".card"))).toEqual([
      "block-product-card__media",
      "block-product-card__body",
    ]);
    const img = root.querySelector<HTMLImageElement>("img.block-product-card__image")!;
    expect([img.getAttribute("src"), img.alt, img.width, img.height]).toEqual([
      "/lamp.png",
      "lamp",
      400,
      400,
    ]);
    expect([img.getAttribute("loading"), img.getAttribute("decoding")]).toEqual(["lazy", "async"]);
    expect(childClasses(root.querySelector(".block-product-card__body"))).toEqual([
      "block-product-card__badges",
      "block-product-card__title",
      "block-product-card__description",
      "block-product__rating",
      "block-product__price",
      "block-product-card__stock",
      "block-product-card__actions",
    ]);
    expect(
      all(root, "ul.block-product-card__badges > li > .tag").map((tag) => [
        text(tag),
        tag.classList.contains("tag--sm"),
        tag.classList.contains("tag--error"),
      ]),
    ).toEqual([
      ["Sale", true, true],
      ["Last few", true, false],
    ]);
    expect(text(root.querySelector(".block-product-card__description"))).toBe("Lighting");
    expect(text(root.querySelector(".block-product-card__stock"))).toBe("3 left");
    expect(childClasses(root.querySelector(".block-product-card__actions"))).toEqual([
      "text-default-body-medium",
      "block-product-card__extra",
    ]);
    expect(slotted(root.querySelector(".block-product-card__extra")!, "actions")).not.toBeNull();
  });

  it("says the rating and the reduced price in words, once each", () => {
    const root = render(ProductCard, { product: LAMP });
    const rating = root.querySelector("div.block-product__rating.block-product__rating--sm")!;
    const stars = rating.querySelector(":scope > span.block-product__stars")!;
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert") || (stars as HTMLElement).inert).toBe(true);
    expect(stars.querySelector(part("rating-group", "root"))).not.toBeNull();
    expect(all(rating, ":scope > .block-product__sr").map(text)).toEqual([
      "4.6 out of 5 stars",
      "Reviews: 128",
    ]);
    const count = rating.querySelector(".block-product__reviews")!;
    expect([text(count), count.getAttribute("aria-hidden")]).toEqual(["128", "true"]);

    const price = root.querySelector(".block-product__price")!;
    expect(childClasses(price)).toEqual([
      "block-product__amount",
      "block-product__compare",
      "block-product__note",
    ]);
    expect(price.querySelector(".block-product__amount")!.textContent).toBe("Now $80.00");
    const was = price.querySelector("s.block-product__compare")!;
    expect(was.textContent).toBe("Was $100.00");
    expect(all(price, ".block-product__sr").map((el) => el.textContent)).toEqual(["Now ", "Was "]);
    expect(text(price.querySelector(".block-product__note"))).toBe("each");
  });

  it("takes its own words, and draws no hidden span for an empty one", () => {
    const root = render(ProductCard, {
      product: LAMP,
      ratingLabel: "Rated {value} of {max}",
      reviewsLabel: "{count} reviews",
      priceLabel: "{price}",
      compareAtLabel: "{price} before",
    });
    expect(all(root, ".block-product__rating > .block-product__sr").map(text)).toEqual([
      "Rated 4.6 of 5",
      "128 reviews",
    ]);
    const price = root.querySelector(".block-product__price")!;
    expect(
      price.querySelector(".block-product__amount")!.innerHTML.replace(/<!--.*?-->/g, ""),
    ).toBe("$80.00");
    expect(price.querySelector(".block-product__compare")!.textContent).toBe("$100.00 before");
  });

  it("makes a linked product's title its one link, with the product's click", () => {
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    const root = render(ProductCard, { product: { ...LAMP, onClick } });
    const links = all(root, "a");
    expect(links).toHaveLength(1);
    const link = links[0] as HTMLAnchorElement;
    expect(link.parentElement!.tagName).toBe("H3");
    expect(link.getAttribute("href")).toBe("#lamp");
    expect(classNames(link)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-product-card__link"]),
    );
    expect(text(link)).toBe("Arc lamp");
    link.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it.each(["stacked", "row"] as const)("lays out as %s", (layout) => {
    const root = render(ProductCard, { product: STOOL, layout });
    expect(root.classList.contains(`block-product-card--${layout}`)).toBe(true);
  });

  it.each(["square", "portrait", "landscape"] as const)("crops to %s", (aspectRatio) => {
    const root = render(ProductCard, { product: LAMP, aspectRatio });
    expect(root.classList.contains(`block-product-card--aspect-${aspectRatio}`)).toBe(true);
  });

  it("takes a heading level, another element, a class and attributes", () => {
    const root = render(ProductCard, {
      product: STOOL,
      headingLevel: 5,
      as: "li",
      class: "mine",
      "data-testid": "card",
    } as never);
    expect(root.tagName).toBe("LI");
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("block-product-card")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("card");
    expect(root.querySelector("h5.block-product-card__title")).not.toBeNull();
  });

  it("has no actions row without an add label or an actions slot, and one for either", () => {
    expect(
      render(ProductCard, { product: STOOL }).querySelector(".block-product-card__actions"),
    ).toBeNull();
    const withSlot = render(ProductCard, { product: STOOL, actions: slot("actions") });
    expect(childClasses(withSlot.querySelector(".block-product-card__actions"))).toEqual([
      "block-product-card__extra",
    ]);
    const withAdd = render(ProductCard, { product: STOOL, addLabel: "Add" });
    expect(withAdd.querySelector(".block-product-card__extra")).toBeNull();
    expect(withAdd.querySelector(".block-product-card__add")).not.toBeNull();
  });

  it("reports the product's id from an add button described by the title", () => {
    const onProductAdd = vi.fn();
    const root = render(ProductCard, { product: STOOL, addLabel: "Add to cart", onProductAdd });
    const add = root.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(text(add)).toBe("Add to cart");
    expect(classNames(add)).toEqual(expect.arrayContaining(["btn--primary", "btn--sm"]));
    expect(add.getAttribute("aria-describedby")).toBe(root.querySelector("h3")!.id);
    add.click();
    expect(onProductAdd.mock.calls).toEqual([["stool"]]);
  });

  it("shows the add button busy while adding, and reports nothing", () => {
    const onProductAdd = vi.fn();
    const root = render(ProductCard, {
      product: STOOL,
      addLabel: "Add",
      adding: true,
      onProductAdd,
    });
    const add = root.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(add.getAttribute("aria-busy")).toBe("true");
    add.click();
    expect(onProductAdd).not.toHaveBeenCalled();
  });

  it("disables the button of a product that can't be bought, with its own words", () => {
    const onProductAdd = vi.fn();
    const root = render(ProductCard, {
      product: VASE,
      addLabel: "Add",
      unavailableLabel: "Sold out",
      adding: true,
      onProductAdd,
    });
    const add = root.querySelector<HTMLButtonElement>("button.block-product-card__add")!;
    expect(text(add)).toBe("Sold out");
    expect(add.disabled).toBe(true);
    expect(add.classList.contains("btn--secondary")).toBe(true);
    expect(add.hasAttribute("aria-busy")).toBe(false);
    expect(add.getAttribute("aria-describedby")).toBe(root.querySelector("h3")!.id);
    add.click();
    expect(onProductAdd).not.toHaveBeenCalled();
    // Without its own words, the add label.
    const plain = render(ProductCard, { product: VASE, addLabel: "Add" });
    expect(text(plain.querySelector(".block-product-card__add"))).toBe("Add");
  });
});

// ── ProductGrid ─────────────────────────────────────────────────────────────

const cards = (root: ParentNode) => all(root, "li.block-product-grid__item > article");
const cardTitles = (root: ParentNode) => all(root, ".block-product-card__title").map(text);

describe("ProductGrid", () => {
  it("renders a section named by its title, over a list of cards a level below", () => {
    const root = render(ProductGrid, { title: "Prints", products: PRODUCTS });
    expect(root.tagName).toBe("SECTION");
    expect(classNames(root)).toEqual(
      expect.arrayContaining(["block-section", "block-product-grid", "block-product-grid--grid"]),
    );
    expectNamedByTitle(root, "Prints");
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-product-grid__layout");
    expect(childClasses(layout)).toEqual(["section-header", "block-product-grid__body"]);
    const list = layout.querySelector(".block-product-grid__body > ul")!;
    expect(classNames(list)).toEqual([
      "block-grid",
      "block-grid--cols-3",
      "block-grid--gap-md",
      "block-product-grid__list",
    ]);
    expect(cardTitles(root)).toEqual(["Arc lamp", "Oak stool", "Clay vase"]);
    expect(
      cards(root).every((card) => card.classList.contains("block-product-card--stacked")),
    ).toBe(true);
    expect(all(root, "h3.block-product-card__title")).toHaveLength(3);
    expect(root.querySelector(".block-product-grid__toolbar")).toBeNull();
    expect(root.querySelector(".block-product-grid__footer")).toBeNull();
  });

  it("is unnamed without a title, with cards at the section's level", () => {
    const root = render(ProductGrid, { products: PRODUCTS });
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(all(root, "h2.block-product-card__title")).toHaveLength(3);
  });

  it("keeps the caller's name over its own", () => {
    const root = render(ProductGrid, { title: "Prints", products: PRODUCTS, "aria-label": "Shop" });
    expect(root.getAttribute("aria-label")).toBe("Shop");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("takes a heading level, and the header's text and actions", () => {
    const root = render(ProductGrid, {
      title: "Prints",
      description: "Everything in stock.",
      actions: slot("actions"),
      headingLevel: 3,
      products: PRODUCTS,
    });
    expectNamedByTitle(root, "Prints", 3);
    expect(text(root.querySelector(".section-header__description"))).toBe("Everything in stock.");
    expect(slotted(root.querySelector(".section-header")!, "actions")).not.toBeNull();
    expect(all(root, "h4.block-product-card__title")).toHaveLength(3);
  });

  it.each([2, 3, 4] as const)("lays out in %i columns", (columns) => {
    const root = render(ProductGrid, { products: PRODUCTS, columns });
    expect(root.querySelector("ul")!.classList.contains(`block-grid--cols-${columns}`)).toBe(true);
  });

  it("lists rows as row cards, outside the grid", () => {
    const root = render(ProductGrid, { products: PRODUCTS, variant: "list", columns: 4 });
    expect(root.classList.contains("block-product-grid--list")).toBe(true);
    expect(root.querySelector("ul")!.className).toBe("block-product-grid__list");
    expect(cards(root).every((card) => card.classList.contains("block-product-card--row"))).toBe(
      true,
    );
  });

  it("hands each card the crop, the add button and the labels", () => {
    const onProductAdd = vi.fn();
    const root = render(ProductGrid, {
      products: PRODUCTS,
      aspectRatio: "portrait",
      addLabel: "Add",
      unavailableLabel: "Sold out",
      addingId: "stool",
      onProductAdd,
      ratingLabel: "Rated {value}",
      reviewsLabel: "{count} reviews",
    });
    expect(
      cards(root).every((card) => card.classList.contains("block-product-card--aspect-portrait")),
    ).toBe(true);
    const adds = all(root, "button.block-product-card__add") as HTMLButtonElement[];
    expect(adds.map(text)).toEqual(["Add", "Add", "Sold out"]);
    expect(adds.map((add) => add.getAttribute("aria-busy"))).toEqual([null, "true", null]);
    expect(adds[2]!.disabled).toBe(true);
    adds[0]!.click();
    expect(onProductAdd.mock.calls).toEqual([["lamp"]]);
    expect(all(root, ".block-product__rating > .block-product__sr").map(text)).toEqual([
      "Rated 4.6",
      "128 reviews",
    ]);
  });

  it("writes the count as plain text unless it is to be announced", () => {
    const plain = render(ProductGrid, { products: PRODUCTS, countLabel: "3 products" });
    const count = plain.querySelector("p.block-product-grid__count.text-default-body-medium")!;
    expect(text(count)).toBe("3 products");
    expect(count.hasAttribute("role")).toBe(false);
    expect(childClasses(plain.querySelector(".block-product-grid__toolbar"))).toEqual([
      "block-product-grid__count",
    ]);
    const live = render(ProductGrid, {
      products: PRODUCTS,
      countLabel: "3 products",
      announceCount: true,
    });
    expect(live.querySelector(".block-product-grid__count")!.getAttribute("role")).toBe("status");
    // Nothing to announce without a count.
    const none = render(ProductGrid, { products: PRODUCTS, announceCount: true });
    expect(none.querySelector(".block-product-grid__toolbar")).toBeNull();
  });

  it("holds the toolbar slot and a sort Select in the tools", () => {
    const root = render(ProductGrid, {
      products: PRODUCTS,
      toolbar: slot("toolbar"),
      sort: SORT,
      defaultSortValue: "price",
    });
    const tools = root.querySelector(".block-product-grid__toolbar > .block-product-grid__tools")!;
    expect(childClasses(tools)).toEqual([
      "block-product-grid__toolbar-slot",
      "block-product-grid__sort",
    ]);
    expect(slotted(tools, "toolbar")).not.toBeNull();
    const select = tools.querySelector(
      ".block-product-grid__sort > .select-field.select-field--sm",
    )!;
    expect(text(select.querySelector(part("select", "label")))).toBe("Sort by");
    expect(text(select.querySelector(part("select", "value-text")))).toBe("Price");
  });

  it("reports the chosen order, and shows it", async () => {
    const onSortChange = vi.fn();
    const root = render(ProductGrid, {
      products: PRODUCTS,
      sort: SORT,
      defaultSortValue: "new",
      onSortChange,
    });
    await settle();
    press(root.querySelector(part("select", "trigger"))!);
    await settle();
    const option = all(document, part("select", "item")).find((el) => text(el) === "Price")!;
    press(option);
    await settle();
    expect(onSortChange.mock.calls).toEqual([["price"]]);
    expect(text(root.querySelector(part("select", "value-text")))).toBe("Price");
  });

  it("draws a product's own actions only for a product that has them", () => {
    const products: ProductGridProduct[] = [{ ...LAMP, actions: "save" }, STOOL];
    const root = render(ProductGrid, {
      products,
      productActions: createRawSnippet<[ProductGridProduct, number]>((product, index) => ({
        render: () => `<i data-own>${product().id}:${index()}:${product().actions}</i>`,
      })),
    });
    const [first, second] = cards(root);
    expect(
      text(first!.querySelector(".block-product-card__actions > .block-product-card__extra")),
    ).toBe("lamp:0:save");
    expect(second!.querySelector(".block-product-card__actions")).toBeNull();
    // Without the snippet, the marker draws nothing.
    const none = render(ProductGrid, { products });
    expect(none.querySelector(".block-product-card__actions")).toBeNull();
  });

  it("shows the empty slot in place of the list, and only then", () => {
    const empty = render(ProductGrid, { title: "Prints", products: [], noProducts: slot("none") });
    expect(empty.querySelector("ul")).toBeNull();
    expect(
      slotted(
        empty.querySelector(".block-product-grid__body > .block-product-grid__empty")!,
        "none",
      ),
    ).not.toBeNull();
    const bare = render(ProductGrid, { products: [] });
    expect(childClasses(bare.querySelector(".block-product-grid__body"))).toEqual([]);
    const full = render(ProductGrid, { products: PRODUCTS, noProducts: slot("none") });
    expect(full.querySelector(".block-product-grid__empty")).toBeNull();
  });

  it("puts the footer after the body", () => {
    const root = render(ProductGrid, { products: PRODUCTS, footer: slot("footer") });
    expect(childClasses(layoutOf(root))).toEqual([
      "block-product-grid__body",
      "block-product-grid__footer",
    ]);
    expect(slotted(root.querySelector(".block-product-grid__footer")!, "footer")).not.toBeNull();
  });

  it("passes the section's own props through", () => {
    const root = render(ProductGrid, {
      products: PRODUCTS,
      tone: "inverse",
      padding: "sm",
      width: "md",
      class: "mine",
      id: "shop",
    });
    expect(classNames(root)).toEqual(
      expect.arrayContaining(["block-section--inverse", "block-section--padding-sm", "mine"]),
    );
    expect(root.id).toBe("shop");
    expect(root.querySelector(".block-container--md")).not.toBeNull();
  });
});

// ── ProductHeader ───────────────────────────────────────────────────────────

const HEADER = {
  title: "Coast print",
  price: { amount: "$68.00" },
  quantityLabel: "Quantity",
  addLabel: "Add to cart",
};
const thumbs = (root: ParentNode) =>
  all(
    root,
    "ul.block-product-header__thumbs > li.block-product-header__thumb > button",
  ) as HTMLButtonElement[];
const quantityInput = (root: ParentNode) =>
  root.querySelector<HTMLInputElement>(
    `.block-product-header__purchase ${part("number-input", "input")}`,
  )!;
const segment = (root: ParentNode, value: string) =>
  root.querySelector<HTMLInputElement>(`${part("segment-group", "item")} input[value="${value}"]`)!;
const swatch = (root: ParentNode, value: string) =>
  root.querySelector<HTMLInputElement>(
    `input.block-product-header__swatch-input[value="${value}"]`,
  )!;

describe("ProductHeader", () => {
  it("renders a section named by its h1, with the price and the buy form", () => {
    const root = render(ProductHeader, HEADER);
    expect(classNames(root)).toEqual(
      expect.arrayContaining([
        "block-section",
        "block-product-header",
        "block-product-header--media-start",
      ]),
    );
    expectNamedByTitle(root, "Coast print", 1);
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-product-header__layout");
    expect(childClasses(layout)).toEqual(["block-product-header__info"]);
    expect(childClasses(layout.firstElementChild)).toEqual([
      "section-header",
      "block-product__price",
      "block-product-header__buy",
    ]);
    expect(root.querySelector(".block-product__price--lg")).not.toBeNull();
    const form = root.querySelector("form.block-product-header__buy")!;
    expect(childClasses(form)).toEqual(["block-product-header__purchase"]);
    expect(childClasses(form.firstElementChild)).toEqual([
      "field",
      "block-product-header__actions",
    ]);
    const quantity = form.querySelector(".field.block-product-header__quantity.field--lg")!;
    expect(text(quantity.querySelector("label"))).toBe("Quantity");
    expect(quantityInput(root).value).toBe("1");
    expect(quantityInput(root).getAttribute("aria-valuemin")).toBe("1");
    expect(quantityInput(root).getAttribute("aria-valuemax")).toBe("99");
    const add = form.querySelector<HTMLButtonElement>("button.block-product-header__add")!;
    expect([add.type, text(add), add.classList.contains("btn--lg")]).toEqual([
      "submit",
      "Add to cart",
      true,
    ]);
  });

  it("keeps the caller's name, and takes a level and a description", () => {
    const root = render(ProductHeader, {
      ...HEADER,
      description: "A coast at dusk.",
      headingLevel: 2,
      mediaPosition: "end",
      "aria-label": "Product",
    });
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.classList.contains("block-product-header--media-end")).toBe(true);
    expect(text(root.querySelector("h2.section-header__title"))).toBe("Coast print");
    expect(text(root.querySelector(".section-header__description"))).toBe("A coast at dusk.");
  });

  it("draws one image alone, with no carousel", () => {
    const root = render(ProductHeader, { ...HEADER, images: [IMAGES[0]!] });
    const media = root.querySelector(
      ".block-product-header__layout > .block-product-header__media",
    )!;
    expect(media.nextElementSibling!.className).toBe("block-product-header__info");
    expect(childClasses(media)).toEqual(["block-product-header__image"]);
    expect(media.querySelector("img")!.getAttribute("alt")).toBe("front");
  });

  it("draws several images as a Carousel over thumbnails that move it", async () => {
    const root = render(ProductHeader, { ...HEADER, images: IMAGES });
    await settle();
    const media = root.querySelector(".block-product-header__media")!;
    const carousel = media.querySelector(".block-product-header__carousel")!;
    expect(
      carousel.getAttribute("aria-label") ??
        carousel.querySelector("[aria-label='Product images']")?.getAttribute("aria-label"),
    ).toBe("Product images");
    expect(all(carousel, "img.block-product-header__image")).toHaveLength(3);
    expect(carousel.querySelector(part("carousel", "indicator-group"))).toBeNull();
    const buttons = thumbs(root);
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Show image 1 of 3",
      "Show image 2 of 3",
      "Show image 3 of 3",
    ]);
    expect(buttons.every((button) => button.type === "button")).toBe(true);
    expect(buttons.map((button) => button.getAttribute("aria-current"))).toEqual([
      "true",
      null,
      null,
    ]);
    const small = buttons[0]!.querySelector("img.block-product-header__thumb-image")!;
    expect([small.getAttribute("alt"), small.getAttribute("src")]).toEqual(["", "/front.png"]);
    buttons[2]!.click();
    flushSync();
    // Polled, not read once after settle(): the Carousel's zag machine moves
    // the slide on its own schedule, and on a loaded CI runner one macrotask
    // wasn't always enough (the first thumbnail was still current).
    await vi.waitFor(() =>
      expect(thumbs(root).map((button) => button.getAttribute("aria-current"))).toEqual([
        null,
        null,
        "true",
      ]),
    );
  });

  it("takes its own words for the gallery and its buttons", () => {
    const root = render(ProductHeader, {
      ...HEADER,
      images: IMAGES.slice(0, 2),
      galleryLabel: "Pictures",
      imageLabel: "Picture {index}/{count}",
    });
    expect(root.querySelector("[aria-label='Pictures']")).not.toBeNull();
    expect(thumbs(root).map((button) => button.getAttribute("aria-label"))).toEqual([
      "Picture 1/2",
      "Picture 2/2",
    ]);
  });

  it("draws badges, a rating, the stock line and the slots, in order", () => {
    const root = render(ProductHeader, {
      ...HEADER,
      badges: [{ label: "New", variant: "brand" }, { label: "Limited" }],
      rating: { value: 4.5, count: 12 },
      stock: "In stock",
      actions: slot("actions"),
      details: slot("details"),
      children: slot("children"),
    });
    expect(childClasses(root.querySelector(".block-product-header__info"))).toEqual([
      "block-product-header__badges",
      "section-header",
      "block-product__rating",
      "block-product__price",
      "block-product-header__stock",
      "block-product-header__buy",
      "block-product-header__details",
    ]);
    expect(
      all(root, "ul.block-product-header__badges > li.block-product-header__badge > .tag").map(
        (tag) => [
          text(tag),
          tag.classList.contains("tag--subdued"),
          tag.classList.contains("tag--sm"),
        ],
      ),
    ).toEqual([
      ["New", true, true],
      ["Limited", true, true],
    ]);
    const rating = root.querySelector(".block-product__rating")!;
    expect(rating.tagName).toBe("DIV");
    expect(rating.classList.contains("block-product__rating--md")).toBe(true);
    expect(text(root.querySelector("p.block-product-header__stock.text-default-body-medium"))).toBe(
      "In stock",
    );
    const actions = root.querySelector(".block-product-header__actions")!;
    expect(actions.lastElementChild).toBe(slotted(root, "actions"));
    expect(
      slotted(root.querySelector(".block-product-header__details")!, "details"),
    ).not.toBeNull();
    const extra = root.querySelector(".block-section__inner > .block-product-header__extra")!;
    expect(extra.previousElementSibling!.className).toBe("block-product-header__layout");
    expect(slotted(extra, "children")).not.toBeNull();
  });

  it("makes the rating a link when it is given somewhere to lead", () => {
    const root = render(ProductHeader, {
      ...HEADER,
      rating: { value: 4.5, count: 12 },
      ratingHref: "#reviews",
    });
    const rating = root.querySelector<HTMLAnchorElement>("a.block-product__rating")!;
    expect(rating.getAttribute("href")).toBe("#reviews");
    expect(classNames(rating)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-product__rating--md"]),
    );
    expect(all(rating, ".block-product__sr").map(text)).toEqual([
      "4.5 out of 5 stars",
      "Reviews: 12",
    ]);
  });

  it("draws each option as its kind, showing the first value it can", () => {
    const root = render(ProductHeader, { ...HEADER, options: OPTIONS });
    const kinds = all(root, ".block-product-header__options > .block-product-header__option");
    expect(kinds.map((el) => el.className.split(" ")[1])).toEqual([
      "block-product-header__option--button",
      "block-product-header__option--swatch",
      "block-product-header__option--select",
    ]);
    // Buttons: words for the eye, and a SegmentedControl named the same.
    const label = kinds[0]!.querySelector("p.block-product-header__option-label")!;
    expect([text(label), label.getAttribute("aria-hidden")]).toEqual(["Size", "true"]);
    const group = kinds[0]!.querySelector(part("segment-group", "root"))!;
    expect(group.getAttribute("aria-label")).toBe("Size");
    expect(all(group, part("segment-group", "item-text")).map(text)).toEqual(["A3", "A2", "A1"]);
    expect(segment(root, "a3").checked).toBe(true);
    expect(segment(root, "a1").disabled).toBe(true);
    // Swatches: a radiogroup of native radios, named by the label.
    const name = kinds[1]!.querySelector("p.block-product-header__option-label > span[id]")!;
    expect(text(name)).toBe("Colour");
    const shown = kinds[1]!.querySelector(".block-product-header__option-value")!;
    expect([text(shown), shown.getAttribute("aria-hidden")]).toEqual(["Sand", "true"]);
    const radios = kinds[1]!.querySelector("div.block-product-header__swatches")!;
    expect([radios.getAttribute("role"), radios.getAttribute("aria-labelledby")]).toEqual([
      "radiogroup",
      name.id,
    ]);
    const labels = all(radios, ":scope > label.block-product-header__swatch");
    expect(labels.map((el) => text(el.querySelector(".block-product__sr")))).toEqual([
      "Sand",
      "Moss",
    ]);
    expect(all(radios, "input").map((el) => (el as HTMLInputElement).name)).toEqual([
      "colour",
      "colour",
    ]);
    expect(swatch(root, "sand").checked).toBe(true);
    const chip = labels[1]!.querySelector<HTMLElement>("span.block-product-header__swatch-chip")!;
    expect(chip.getAttribute("aria-hidden")).toBe("true");
    expect(chip.style.getPropertyValue("--block-product-header-swatch")).toBe("#5d7052");
    // A Select, labelled.
    expect(text(kinds[2]!.querySelector(part("select", "label")))).toBe("Frame");
    expect(text(kinds[2]!.querySelector(part("select", "value-text")))).toBe("No frame");
  });

  it("starts from a default selection and reports each choice whole", async () => {
    const onSelectionChange = vi.fn();
    const root = render(ProductHeader, {
      ...HEADER,
      options: OPTIONS,
      defaultSelection: { size: "a2", colour: "moss" },
      onSelectionChange,
    });
    await settle();
    expect(segment(root, "a2").checked).toBe(true);
    expect(swatch(root, "moss").checked).toBe(true);
    press(swatch(root, "sand"));
    await settle();
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      size: "a2",
      colour: "sand",
      frame: "none",
    });
    expect(text(root.querySelector(".block-product-header__option-value"))).toBe("Sand");
    press(segment(root, "a3"));
    await settle();
    expect(onSelectionChange).toHaveBeenLastCalledWith({
      size: "a3",
      colour: "sand",
      frame: "none",
    });
    expect(onSelectionChange).toHaveBeenCalledTimes(2);
  });

  it("clamps the quantity it starts with, and reports a typed one", async () => {
    const onQuantityChange = vi.fn();
    const root = render(ProductHeader, {
      ...HEADER,
      defaultQuantity: 9,
      maxQuantity: 5,
      onQuantityChange,
    });
    await settle();
    expect(quantityInput(root).value).toBe("5");
    expect(quantityInput(root).getAttribute("aria-valuemax")).toBe("5");
    type(quantityInput(root), "3");
    await settle();
    expect(onQuantityChange).toHaveBeenLastCalledWith(3);
  });

  it("hides the quantity field when asked", () => {
    const root = render(ProductHeader, {
      ...HEADER,
      showQuantity: false,
      quantityLabel: undefined,
    } as never);
    expect(root.querySelector(".block-product-header__quantity")).toBeNull();
    expect(childClasses(root.querySelector(".block-product-header__purchase"))).toEqual([
      "block-product-header__actions",
    ]);
  });

  it("reports the selection and the quantity when the form submits", async () => {
    const onAddToCart = vi.fn();
    const root = render(ProductHeader, {
      ...HEADER,
      options: OPTIONS,
      defaultSelection: { frame: "oak" },
      defaultQuantity: 2,
      onAddToCart,
    });
    await settle();
    const event = new Event("submit", { bubbles: true, cancelable: true });
    root.querySelector("form")!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onAddToCart.mock.calls).toEqual([
      [
        {
          selection: { size: "a3", colour: "sand", frame: "oak" },
          quantity: 2,
        },
      ],
    ]);
  });

  it("shows the button busy while adding, and reports nothing", () => {
    const onAddToCart = vi.fn();
    const root = render(ProductHeader, { ...HEADER, adding: true, onAddToCart });
    expect(root.querySelector(".block-product-header__add")!.getAttribute("aria-busy")).toBe(
      "true",
    );
    submitForm(root);
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("disables everything for a product that can't be bought", () => {
    const onAddToCart = vi.fn();
    const root = render(ProductHeader, {
      ...HEADER,
      options: OPTIONS,
      unavailable: true,
      unavailableLabel: "Sold out",
      adding: true,
      onAddToCart,
    } as never);
    const add = root.querySelector<HTMLButtonElement>(".block-product-header__add")!;
    expect([text(add), add.disabled, add.hasAttribute("aria-busy")]).toEqual([
      "Sold out",
      true,
      false,
    ]);
    expect(quantityInput(root).disabled).toBe(true);
    expect(swatch(root, "sand").disabled).toBe(true);
    expect(segment(root, "a3").disabled).toBe(true);
    submitForm(root);
    expect(onAddToCart).not.toHaveBeenCalled();
  });
});

// ── CategoryFilters ─────────────────────────────────────────────────────────

const INLINE = {
  variant: "inline" as const,
  title: "Filters",
  groups: GROUPS,
  clearLabel: "Clear all",
};
const chips = (root: ParentNode) =>
  all(root, "ul.block-category-filters__active > li.block-category-filters__chip");
const chipLabels = (root: ParentNode) =>
  chips(root).map((chip) => text(chip.querySelector(".tag__label")));
const chipRemove = (root: ParentNode, at: number) =>
  chips(root)[at]!.querySelector<HTMLButtonElement>(".tag__remove")!;
const checkbox = (root: ParentNode, label: string) =>
  all(root, ".block-category-filters__option")
    .find((li) => text(li).startsWith(label))!
    .querySelector<HTMLInputElement>("input[type=checkbox]")!;

describe("CategoryFilters, inline", () => {
  it("renders a group named by its title, holding an open Accordion of the groups", () => {
    const root = render(CategoryFilters, INLINE);
    expect(root.tagName).toBe("DIV");
    expect(classNames(root)).toEqual(["block-category-filters", "block-category-filters--inline"]);
    const layout = root.firstElementChild!;
    expect(layout.className).toBe("block-category-filters__layout");
    expect(childClasses(layout)).toEqual(["block-category-filters__panel"]);
    const panel = layout.firstElementChild!;
    const title = panel.querySelector(
      "h2.block-category-filters__title.text-strong-heading-small",
    )!;
    expect([panel.getAttribute("role"), panel.getAttribute("aria-labelledby")]).toEqual([
      "group",
      title.id,
    ]);
    expect([text(title), title.getAttribute("tabindex")]).toEqual(["Filters", "-1"]);
    // Nothing chosen: no clear button, and no chips.
    expect(childClasses(panel.querySelector(".block-category-filters__header"))).toEqual([
      "block-category-filters__title",
    ]);
    expect(childClasses(panel.querySelector(".block-category-filters__body"))).toEqual([
      "accordion",
    ]);
    const accordion = panel.querySelector(
      ".accordion.accordion--sm.block-category-filters__groups",
    )!;
    expect(all(accordion, "h3.accordion__header").map(text)).toEqual(["Topic", "Rating", "Price"]);
    expect(
      all(accordion, part("accordion", "item")).map((item) => item.getAttribute("data-state")),
    ).toEqual(["open", "open", "open"]);
    expect(root.querySelector(".block-category-filters__status")).toBeNull();
    expect(root.querySelector(".block-category-filters__bar")).toBeNull();
    expect(root.querySelector(part("dialog", "trigger"))).toBeNull();
  });

  it("draws checkboxes, radios and two ranges, by the group's kind", () => {
    const root = render(CategoryFilters, {
      ...INLINE,
      defaultValue: { rating: ["3"], price: [20, 60] },
    });
    const options = all(
      root,
      "ul.block-category-filters__options > li.block-category-filters__option",
    );
    expect(options.map(text)).toEqual(["Coast (4)", "Meadow", "Dusk"]);
    expect(checkbox(root, "Dusk").disabled).toBe(true);
    const radios = root.querySelector(
      `.radio-group.block-category-filters__options > ${part("radio-group", "root")}`,
    )!;
    expect(radios.getAttribute("aria-label")).toBe("Rating");
    expect(all(radios, part("radio-group", "item-text")).map(text)).toEqual([
      "4 and up",
      "3 and up",
    ]);
    expect(radios.querySelector<HTMLInputElement>("input[value='3']")!.checked).toBe(true);
    const ranges = all(root, `.block-category-filters__range ${part("slider", "root")}`);
    expect(ranges).toHaveLength(2);
    expect(
      all(root, `.block-category-filters__range ${part("slider", "thumb")}`).map((thumb) => [
        thumb.getAttribute("aria-label"),
        thumb.getAttribute("aria-valuenow"),
      ]),
    ).toEqual([
      ["Minimum", "20"],
      ["Maximum", "60"],
    ]);
  });

  it("shows what is chosen as removable chips, with a clear button", () => {
    const root = render(CategoryFilters, {
      ...INLINE,
      defaultValue: { topic: ["coast", "meadow"], rating: ["4"] },
    });
    expect(chipLabels(root)).toEqual(["Coast", "Meadow", "4 and up"]);
    expect(
      chips(root).map((chip) => chip.querySelector(".tag__remove")!.getAttribute("aria-label")),
    ).toEqual(["Remove filter: Coast", "Remove filter: Meadow", "Remove filter: 4 and up"]);
    expect(chips(root)[0]!.querySelector(".tag.tag--neutral.tag--subdued")).not.toBeNull();
    const clear = root.querySelector<HTMLButtonElement>(
      ".block-category-filters__header > button.block-category-filters__clear",
    )!;
    expect([
      text(clear),
      clear.classList.contains("btn--ghost"),
      clear.classList.contains("btn--sm"),
    ]).toEqual(["Clear all", true, true]);
    expect(checkbox(root, "Coast").checked).toBe(true);
  });

  it("hides the chips when asked, and the clear button without its label", () => {
    const root = render(CategoryFilters, {
      ...INLINE,
      clearLabel: undefined,
      showActive: false,
      defaultValue: { topic: ["coast"] },
    });
    expect(root.querySelector(".block-category-filters__active")).toBeNull();
    expect(root.querySelector(".block-category-filters__clear")).toBeNull();
  });

  it("reports a ticked box, and shows it", async () => {
    const onFiltersChange = vi.fn();
    const root = render(CategoryFilters, { ...INLINE, onFiltersChange });
    await settle();
    press(checkbox(root, "Meadow"));
    await settle();
    expect(onFiltersChange.mock.calls).toEqual([[{ topic: ["meadow"] }]]);
    expect(chipLabels(root)).toEqual(["Meadow"]);
    press(checkbox(root, "Meadow"));
    await settle();
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
    expect(chips(root)).toEqual([]);
  });

  it("reports a chosen radio as the group's one value", async () => {
    const onFiltersChange = vi.fn();
    const root = render(CategoryFilters, {
      ...INLINE,
      defaultValue: { rating: ["4"] },
      onFiltersChange,
    });
    await settle();
    press(root.querySelector<HTMLInputElement>(`${part("radio-group", "root")} input[value="3"]`)!);
    await settle();
    expect(onFiltersChange.mock.calls).toEqual([[{ rating: ["3"] }]]);
    expect(chipLabels(root)).toEqual(["3 and up"]);
  });

  it("reports a range's end moved by its thumb, each stopping at the other", async () => {
    const onFiltersChange = vi.fn();
    const root = render(CategoryFilters, {
      ...INLINE,
      defaultValue: { price: [20, 30] },
      onFiltersChange,
    });
    await settle();
    const [low, high] = all(root, part("slider", "thumb")) as HTMLElement[];
    const key = (thumb: HTMLElement, name: string) => {
      thumb.focus();
      thumb.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
      );
      flushSync();
    };
    key(high!, "ArrowRight");
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({ price: [20, 40] });
    expect(chipLabels(root)).toEqual(["$20 – $40"]);
    key(low!, "End");
    await settle();
    // The low end stops at the high one.
    expect(onFiltersChange).toHaveBeenLastCalledWith({ price: [40, 40] });
    expect(
      all(root, part("slider", "thumb")).map((thumb) => thumb.getAttribute("aria-valuenow")),
    ).toEqual(["40", "40"]);
  });

  it("moves focus to the chip that takes a removed one's place, then to the title", async () => {
    const onFiltersChange = vi.fn();
    const root = render(CategoryFilters, {
      ...INLINE,
      defaultValue: { topic: ["coast", "meadow"], rating: ["4"] },
      onFiltersChange,
    });
    await settle();
    press(chipRemove(root, 1));
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({ topic: ["coast"], rating: ["4"] });
    expect(chipLabels(root)).toEqual(["Coast", "4 and up"]);
    expect(document.activeElement).toBe(chipRemove(root, 1));
    press(chipRemove(root, 1));
    await settle();
    expect(document.activeElement).toBe(chipRemove(root, 0));
    press(chipRemove(root, 0));
    await settle();
    expect(chips(root)).toEqual([]);
    expect(document.activeElement).toBe(root.querySelector(".block-category-filters__title"));
  });

  it("clears everything, moving focus to the title", async () => {
    const onFiltersChange = vi.fn();
    const root = render(CategoryFilters, {
      ...INLINE,
      defaultValue: { topic: ["coast"] },
      onFiltersChange,
    });
    await settle();
    press(root.querySelector(".block-category-filters__clear")!);
    await settle();
    expect(onFiltersChange.mock.calls).toEqual([[{}]]);
    expect(root.querySelector(".block-category-filters__clear")).toBeNull();
    expect(checkbox(root, "Coast").checked).toBe(false);
    expect(document.activeElement).toBe(root.querySelector(".block-category-filters__title"));
  });

  it("announces the result only once it changes", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const props = $state({ ...INLINE, resultsLabel: "12 products" });
    app = mount(CategoryFilters, { target, props });
    flushSync();
    const status = target.querySelector("p.block-category-filters__status")!;
    expect([status.getAttribute("role"), status.textContent]).toEqual(["status", ""]);
    props.resultsLabel = "4 products";
    flushSync();
    await settle();
    expect(status.textContent).toBe("4 products");
  });

  it("takes a level, its own words, another element, a class and content", () => {
    const root = render(CategoryFilters, {
      ...INLINE,
      headingLevel: 4,
      removeLabel: "Drop {label}",
      rangeMinLabel: "From",
      rangeMaxLabel: "To",
      defaultValue: { topic: ["coast"] },
      as: "aside",
      class: "mine",
      children: slot("children"),
    });
    expect(root.tagName).toBe("ASIDE");
    expect(classNames(root)).toEqual([
      "block-category-filters",
      "block-category-filters--inline",
      "block-category-filters--with-content",
      "mine",
    ]);
    expect(root.querySelector("h4.block-category-filters__title")).not.toBeNull();
    expect(all(root, "h5.accordion__header")).toHaveLength(3);
    expect(chipRemove(root, 0).getAttribute("aria-label")).toBe("Drop Coast");
    expect(
      all(root, part("slider", "thumb")).map((thumb) => thumb.getAttribute("aria-label")),
    ).toEqual(["From", "To"]);
    expect(
      slotted(
        root.querySelector(".block-category-filters__layout > .block-category-filters__content")!,
        "children",
      ),
    ).not.toBeNull();
  });
});

describe("CategoryFilters, responsive", () => {
  const RESPONSIVE = {
    title: "Filters",
    groups: GROUPS,
    triggerLabel: "Filters",
    applyLabel: "Show results",
    clearLabel: "Clear all",
  };

  it("renders the panel and a trigger, and no Sheet content until it opens", async () => {
    const root = render(CategoryFilters, {
      ...RESPONSIVE,
      defaultValue: { topic: ["coast", "meadow"] },
    });
    await settle();
    expect(classNames(root)).toEqual([
      "block-category-filters",
      "block-category-filters--responsive",
    ]);
    expect(childClasses(root.firstElementChild)).toEqual([
      "block-category-filters__bar",
      "block-category-filters__panel",
    ]);
    const trigger = root.querySelector<HTMLButtonElement>(".block-category-filters__bar > button")!;
    expect(classNames(trigger)).toEqual(
      expect.arrayContaining([
        "btn",
        "btn--secondary",
        "btn--md",
        "block-category-filters__trigger",
      ]),
    );
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const count = trigger.querySelector(
      ".tag.tag--brand.tag--sm.tag--pill.block-category-filters__count",
    )!;
    expect(text(count.querySelector("[aria-hidden='true']"))).toBe("2");
    expect(text(count.querySelector(".block-category-filters__sr"))).toBe("Active filters: 2");
    expect(sheet()).toBeNull();
    expect(document.querySelector(".block-category-filters__sheet")).toBeNull();
  });

  it("has no count on the trigger with nothing chosen", () => {
    const root = render(CategoryFilters, RESPONSIVE);
    const trigger = root.querySelector(".block-category-filters__trigger")!;
    expect(text(trigger)).toBe("Filters");
    expect(trigger.querySelector(".tag")).toBeNull();
  });

  it("opens the filters in a Sheet, with the results, a clear button and a close button", async () => {
    const onFiltersChange = vi.fn();
    const root = render(CategoryFilters, {
      ...RESPONSIVE,
      defaultValue: { topic: ["coast"] },
      resultsLabel: "12 products",
      activeCountLabel: "{count} chosen",
      onFiltersChange,
    });
    await settle();
    expect(text(root.querySelector(".block-category-filters__sr"))).toBe("1 chosen");
    press(root.querySelector(".block-category-filters__trigger")!);
    await settle();
    const popup = sheet()!;
    expect(classNames(popup)).toEqual(expect.arrayContaining(["block-category-filters__sheet"]));
    const title = popup.querySelector(`${part("dialog", "title")}.block-category-filters__title`)!;
    expect([text(title), title.getAttribute("tabindex")]).toEqual(["Filters", "-1"]);
    expect(chipLabels(popup)).toEqual(["Coast"]);
    expect(all(popup, ".accordion__header").map(text)).toEqual(["Topic", "Rating", "Price"]);
    const footer = popup.querySelector(".block-category-filters__footer")!;
    const results = footer.querySelector("p.block-category-filters__results")!;
    expect([results.getAttribute("role"), text(results)]).toEqual(["status", "12 products"]);
    const apply = footer.querySelector<HTMLButtonElement>(".block-category-filters__apply")!;
    expect(classNames(apply)).toEqual(expect.arrayContaining(["btn", "btn--primary", "btn--md"]));
    expect(text(apply)).toBe("Show results");

    // A change inside the Sheet is the block's one value.
    press(checkbox(popup, "Meadow"));
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({ topic: ["coast", "meadow"] });
    expect(chipLabels(root)).toEqual(["Coast", "Meadow"]);
    // Focus stays in the Sheet when a chip goes.
    press(chipRemove(popup, 0));
    await settle();
    expect(document.activeElement).toBe(chipRemove(sheet()!, 0));
    press(footer.querySelector(".block-category-filters__clear")!);
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(document.activeElement).toBe(sheet()!.querySelector(".block-category-filters__title"));

    press(apply);
    await settle();
    expect(sheet()?.getAttribute("data-state") ?? "closed").toBe("closed");
  });
});

// ── Cart ────────────────────────────────────────────────────────────────────

const PAGE = {
  variant: "page" as const,
  title: "Your cart",
  lines: LINES,
  checkoutLabel: "Checkout",
};
const cartLines = (root: ParentNode) => all(root, "ul.block-cart__lines > li.block-cart__line");
const lineIds = (root: ParentNode) =>
  cartLines(root).map((line) => line.getAttribute("data-cart-line"));
const lineOf = (root: ParentNode, id: string) =>
  root.querySelector<HTMLElement>(`[data-cart-line="${id}"]`)!;
const quantityOf = (root: ParentNode, id: string) =>
  lineOf(root, id).querySelector<HTMLInputElement>(part("number-input", "input"))!;
const removeOf = (root: ParentNode, id: string) =>
  lineOf(root, id).querySelector<HTMLButtonElement>("button.block-cart__remove")!;

describe("Cart, page", () => {
  it("renders a section named by its title, with the lines beside the actions", () => {
    const root = render(Cart, PAGE);
    expect(root.tagName).toBe("SECTION");
    expect(classNames(root)).toEqual(
      expect.arrayContaining(["block-section", "block-cart", "block-cart--page"]),
    );
    expectNamedByTitle(root, "Your cart");
    const layout = layoutOf(root);
    expect(layout.className).toBe("block-cart__layout");
    expect(childClasses(layout)).toEqual(["section-header", "block-cart__body"]);
    expect(childClasses(layout.querySelector(".block-cart__body"))).toEqual([
      "block-cart__main",
      "block-cart__aside",
      "block-cart__status",
    ]);
    expect(lineIds(root)).toEqual(["meadow", "coast", "dusk"]);
    expect(childClasses(root.querySelector(".block-cart__aside"))).toEqual(["block-cart__actions"]);
    const status = root.querySelector("p.block-cart__status")!;
    expect([status.getAttribute("role"), status.textContent]).toEqual(["status", ""]);
    expect(sheet()).toBeNull();
  });

  it("draws a line's picture, words, unit price, controls and money", () => {
    const root = render(Cart, PAGE);
    const line = lineOf(root, "meadow");
    expect(childClasses(line)).toEqual([
      "block-cart__media",
      "block-cart__text",
      "block-product__price",
      "block-cart__controls",
      "block-cart__money",
    ]);
    expect(line.querySelector("img.block-cart__image")!.getAttribute("src")).toBe("/meadow.png");
    const title = line.querySelector("h3.block-cart__title.text-emphasis-body-medium")!;
    const link = title.querySelector<HTMLAnchorElement>("a.block-cart__link")!;
    expect([link.getAttribute("href"), text(link)]).toEqual(["#meadow", "Meadow print"]);
    expect(text(line.querySelector("p.block-cart__description"))).toBe("A3, unframed");
    expect(text(line.querySelector("p.block-cart__note"))).toBe("Ships in 3 days");
    const unit = line.querySelector("p.block-product__price--sm.block-cart__unit")!;
    expect(unit.querySelector(".block-product__amount")!.textContent).toBe("Now $24.00");
    expect(line.querySelector("p.block-cart__money")!.textContent).toBe("$48.00");
    expect(
      line.querySelector("p.block-cart__money")!.classList.contains("block-product__price"),
    ).toBe(false);
    expect(text(line.querySelector(".block-cart__quantity label"))).toBe("Quantity: Meadow print");
    expect(quantityOf(root, "meadow").value).toBe("2");
    expect(quantityOf(root, "meadow").getAttribute("aria-valuemin")).toBe("1");
    expect(quantityOf(root, "coast").getAttribute("aria-valuemax")).toBe("3");
    const remove = removeOf(root, "meadow");
    expect(remove.getAttribute("aria-label")).toBe("Remove Meadow print");
    expect(classNames(remove)).toEqual(
      expect.arrayContaining(["btn--ghost", "btn--sm", "btn--icon-only"]),
    );

    // Without a total, the money column holds the price, and there is no unit price.
    const bare = lineOf(root, "coast");
    expect(childClasses(bare)).toEqual([
      "block-cart__text",
      "block-cart__controls",
      "block-product__price",
    ]);
    expect(bare.querySelector("h3")!.querySelector("a")).toBeNull();
    expect(classNames(bare.querySelector(".block-product__price"))).toEqual(
      expect.arrayContaining([
        "block-product__price--sm",
        "block-cart__money",
        "text-emphasis-body-medium",
      ]),
    );
  });

  it("puts line titles a level under the heading", () => {
    const root = render(Cart, {
      ...PAGE,
      headingLevel: 4,
      description: "Three items",
      actions: slot("actions"),
    });
    expectNamedByTitle(root, "Your cart", 4);
    expect(all(root, "h5.block-cart__title")).toHaveLength(3);
    expect(text(root.querySelector(".section-header__description"))).toBe("Three items");
    expect(slotted(root.querySelector(".section-header")!, "actions")).not.toBeNull();
    const deep = render(Cart, { ...PAGE, headingLevel: 6 });
    expect(all(deep, "h6.block-cart__title")).toHaveLength(3);
  });

  it("keeps the caller's name, and passes the section's props through", () => {
    const root = render(Cart, {
      ...PAGE,
      "aria-label": "Basket",
      tone: "inverse",
      class: "mine",
      as: "div",
    } as never);
    expect(root.tagName).toBe("DIV");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(classNames(root)).toEqual(
      expect.arrayContaining(["block-section--inverse", "mine", "block-cart"]),
    );
  });

  it("draws the sums, the slots and both actions in the aside", () => {
    const root = render(Cart, {
      ...PAGE,
      summary: SUMMARY,
      continueLabel: "Keep shopping",
      note: slot("note"),
      footer: slot("footer"),
      statusLabel: "Cart updated",
    });
    expect(childClasses(root.querySelector(".block-cart__aside"))).toEqual([
      "block-cart__note-slot",
      "block-order-summary",
      "block-cart__actions",
      "block-cart__footer",
    ]);
    const rows = all(root, "dl.block-order-summary > div.block-order-summary__row");
    expect(
      rows.map((row) => [text(row.querySelector("dt")), text(row.querySelector("dd"))]),
    ).toEqual([
      ["Subtotal", "$128.00"],
      ["Shipping3 to 5 days", "Free"],
      ["Total", "$128.00"],
    ]);
    expect(text(rows[1]!.querySelector("dt > span.block-order-summary__detail"))).toBe(
      "3 to 5 days",
    );
    expect(rows.map((row) => row.classList.contains("block-order-summary__row--total"))).toEqual([
      false,
      false,
      true,
    ]);
    const buttons = all(root, ".block-cart__actions > *");
    expect(buttons.map((el) => [el.tagName, text(el)])).toEqual([
      ["BUTTON", "Checkout"],
      ["BUTTON", "Keep shopping"],
    ]);
    expect(buttons[0]!.classList.contains("block-cart__checkout")).toBe(true);
    expect(classNames(buttons[1])).toEqual(
      expect.arrayContaining(["btn--secondary", "block-cart__continue"]),
    );
    expect(root.querySelector(".block-cart__status")!.textContent).toBe("Cart updated");
  });

  it("reports checkout and continue from buttons, and shows checkout busy", () => {
    const onCheckout = vi.fn();
    const onContinue = vi.fn();
    const onOpenChange = vi.fn();
    const root = render(Cart, {
      ...PAGE,
      continueLabel: "Keep shopping",
      onCheckout,
      onContinue,
      onOpenChange,
    });
    press(root.querySelector(".block-cart__checkout")!);
    press(root.querySelector(".block-cart__continue")!);
    expect(onCheckout).toHaveBeenCalledOnce();
    expect(onContinue).toHaveBeenCalledOnce();
    // A page has nothing to close.
    expect(onOpenChange).not.toHaveBeenCalled();
    const busy = render(Cart, { ...PAGE, checkingOut: true, onCheckout });
    expect(busy.querySelector(".block-cart__checkout")!.getAttribute("aria-busy")).toBe("true");
  });

  it("draws both actions as links when they lead somewhere", () => {
    const onCheckout = vi.fn();
    const root = render(Cart, {
      ...PAGE,
      checkoutHref: "#checkout",
      continueLabel: "Keep shopping",
      continueHref: "#shop",
      onCheckout,
    });
    const [checkout, onward] = all(root, ".block-cart__actions > a") as HTMLAnchorElement[];
    expect([checkout!.getAttribute("href"), text(checkout)]).toEqual(["#checkout", "Checkout"]);
    expect(classNames(checkout)).toEqual(
      expect.arrayContaining(["btn--primary", "block-cart__checkout"]),
    );
    expect([onward!.getAttribute("href"), text(onward)]).toEqual(["#shop", "Keep shopping"]);
    expect(classNames(onward)).toEqual(
      expect.arrayContaining(["btn--secondary", "block-cart__continue"]),
    );
    checkout!.addEventListener("click", (event) => event.preventDefault());
    checkout!.click();
    expect(onCheckout).toHaveBeenCalledOnce();
    // Busy, a link has nowhere to go.
    const busy = render(Cart, { ...PAGE, checkoutHref: "#checkout", checkingOut: true });
    const link = busy.querySelector(".block-cart__checkout")!;
    expect(link.getAttribute("aria-busy")).toBe("true");
    expect(link.hasAttribute("href")).toBe(false);
  });

  it("takes its own words for the controls and the prices", () => {
    const root = render(Cart, {
      ...PAGE,
      quantityLabel: "How many {title}",
      removeLabel: "Drop {title}",
      priceLabel: "{price} now",
      compareAtLabel: "{price} before",
    });
    expect(text(lineOf(root, "dusk").querySelector("label"))).toBe("How many Dusk postcards");
    expect(removeOf(root, "dusk").getAttribute("aria-label")).toBe("Drop Dusk postcards");
    const unit = lineOf(root, "meadow").querySelector(".block-cart__unit")!;
    expect(unit.querySelector(".block-product__amount")!.textContent).toBe("$24.00 now");
    expect(unit.querySelector(".block-product__compare")!.textContent).toBe("$30.00 before");
  });

  it("reports a typed quantity the line may take, by the line's id", async () => {
    const onLineQuantityChange = vi.fn();
    const root = render(Cart, { ...PAGE, onLineQuantityChange });
    await settle();
    type(quantityOf(root, "coast"), "3");
    await settle();
    expect(onLineQuantityChange.mock.calls).toEqual([["coast", 3]]);
    // Emptied, it reports nothing, and goes back to the line's own on leaving.
    type(quantityOf(root, "coast"), "");
    await settle();
    expect(onLineQuantityChange).toHaveBeenCalledOnce();
    quantityOf(root, "coast").blur();
    lineOf(root, "coast")
      .querySelector(".block-cart__quantity")!
      .dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    flushSync();
    await settle();
    await nextFrame();
    expect(quantityOf(root, "coast").value).toBe("1");
  });

  it("reports a removal by id, and moves focus to the next line once it is gone", async () => {
    const onLineRemove = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    const props = $state({ ...PAGE, onLineRemove, empty: slot("empty") });
    app = mount(Cart, { target, props });
    flushSync();
    await settle();
    const root = target.firstElementChild as HTMLElement;
    press(removeOf(root, "coast"));
    expect(onLineRemove.mock.calls).toEqual([["coast"]]);
    // The caller hasn't made the change yet: nothing moves.
    expect(lineIds(root)).toEqual(["meadow", "coast", "dusk"]);
    props.lines = LINES.filter((line) => line.id !== "coast");
    flushSync();
    await settle();
    expect(lineIds(root)).toEqual(["meadow", "dusk"]);
    expect(document.activeElement).toBe(removeOf(root, "dusk"));
    // The last line's removal goes to the line before it.
    press(removeOf(root, "dusk"));
    props.lines = [LINES[0]!];
    flushSync();
    await settle();
    expect(document.activeElement).toBe(removeOf(root, "meadow"));
    // And the only line's, to the empty state.
    press(removeOf(root, "meadow"));
    props.lines = [];
    flushSync();
    await settle();
    const empty = root.querySelector<HTMLElement>(".block-cart__empty")!;
    expect(empty.getAttribute("tabindex")).toBe("-1");
    expect(slotted(empty, "empty")).not.toBeNull();
    expect(document.activeElement).toBe(empty);
  });

  it("shows the empty state in place of the lines and the aside", () => {
    const root = render(Cart, {
      ...PAGE,
      lines: [],
      summary: SUMMARY,
      empty: markup('<p data-slot="empty">Nothing yet. <a href="#shop">Shop</a></p>'),
      note: slot("note"),
      footer: slot("footer"),
      statusLabel: "Empty",
    });
    expect(childClasses(root.querySelector(".block-cart__body"))).toEqual([
      "block-cart__empty",
      "block-cart__status",
    ]);
    expect(slotted(root, "note")).toBeNull();
    expect(root.querySelector(".block-order-summary")).toBeNull();
    expect(root.querySelector(".block-cart__status")!.textContent).toBe("Empty");
    // The region is there without a slot, too.
    const bare = render(Cart, { ...PAGE, lines: [] });
    expect(bare.querySelector(".block-cart__empty")!.childElementCount).toBe(0);
  });
});

describe("Cart, drawer", () => {
  const DRAWER = {
    title: "Your cart",
    description: "Three items",
    lines: LINES,
    summary: SUMMARY,
    checkoutLabel: "Checkout",
    continueLabel: "Keep shopping",
  };

  it("renders only its trigger while closed, and nothing without one", async () => {
    render(CommerceCart, DRAWER);
    await settle();
    expect(target!.querySelector("[data-open]")!.getAttribute("aria-haspopup")).toBe("dialog");
    expect(target!.querySelector(".block-cart")).toBeNull();
    expect(sheet()).toBeNull();
    render(Cart, DRAWER);
    await settle();
    expect(target!.querySelector("*")).toBeNull();
    expect(sheet()).toBeNull();
  });

  it("opens from its trigger as a Sheet titled and described, with the lines an h3 each", async () => {
    const onOpenChange = vi.fn();
    render(CommerceCart, {
      ...DRAWER,
      onOpenChange,
      class: "mine",
      "data-testid": "cart",
      headingLevel: 5,
    } as never);
    await settle();
    press(target!.querySelector("[data-open]")!);
    await settle();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    const popup = sheet()!;
    expect(classNames(popup)).toEqual(
      expect.arrayContaining(["block-cart", "block-cart--drawer", "mine"]),
    );
    expect(popup.getAttribute("data-testid")).toBe("cart");
    const header = popup.querySelector(".block-cart__header")!;
    expect(text(header.querySelector(part("dialog", "title")))).toBe("Your cart");
    expect(text(header.querySelector(part("dialog", "description")))).toBe("Three items");
    expect(lineIds(popup)).toEqual(["meadow", "coast", "dusk"]);
    expect(all(popup, "h3.block-cart__title")).toHaveLength(3);
    expect(popup.querySelector(".block-cart__layout")).toBeNull();
    expect(popup.querySelector("dl.block-order-summary")).not.toBeNull();
  });

  it("starts open when asked, with no description of its own", async () => {
    render(Cart, { ...DRAWER, description: undefined, defaultOpen: true });
    await settle();
    expect(sheet()!.getAttribute("data-state")).toBe("open");
    expect(sheet()!.querySelector(part("dialog", "description"))).toBeNull();
  });

  it("closes from the continue button, then tells the caller", async () => {
    const calls: string[] = [];
    render(Cart, {
      ...DRAWER,
      defaultOpen: true,
      onOpenChange: (next: boolean) => calls.push(`open:${next}`),
      onContinue: () => calls.push("continue"),
    });
    await settle();
    press(sheet()!.querySelector(".block-cart__continue")!);
    await settle();
    expect(calls).toEqual(["open:false", "continue"]);
    expect(sheet()?.getAttribute("data-state") ?? "closed").toBe("closed");
  });
});

// ── Checkout ────────────────────────────────────────────────────────────────

describe("Checkout", () => {
  it("renders a section named by its h1, the order first and then the form", () => {
    const root = render(Checkout, { ...CHECKOUT, title: "Checkout" });
    expect(classNames(root)).toEqual(
      expect.arrayContaining(["block-section", "block-checkout", "block-checkout--split"]),
    );
    expectNamedByTitle(root, "Checkout", 1);
    const layout = layoutOf(root);
    expect(childClasses(layout)).toEqual(["section-header", "block-checkout__body"]);
    expect(childClasses(layout.querySelector(".block-checkout__body"))).toEqual([
      "block-checkout__summary",
      "block-checkout__form",
    ]);
    const summary = root.querySelector(".block-checkout__summary")!;
    const heading = summary.querySelector(
      "h2.block-checkout__summary-title.text-strong-heading-small",
    )!;
    expect(text(heading)).toBe("Order summary");
    expect([summary.getAttribute("role"), summary.getAttribute("aria-labelledby")]).toEqual([
      "group",
      heading.id,
    ]);
    expect(heading.id).not.toBe(root.getAttribute("aria-labelledby"));
    expect(childClasses(summary)).toEqual([
      "block-checkout__summary-title",
      "block-checkout__lines",
      "block-order-summary",
    ]);
    const form = root.querySelector("form.block-checkout__form")!;
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(childClasses(form)).toEqual([
      "block-checkout__section",
      "block-checkout__section",
      "block-checkout__section",
      "block-checkout__submit",
    ]);
    const submit = form.querySelector<HTMLButtonElement>(".block-checkout__submit > button")!;
    expect([submit.type, text(submit), submit.classList.contains("btn--lg")]).toEqual([
      "submit",
      "Pay now",
      true,
    ]);
  });

  it("is unnamed without a title, with the order's heading at the section's level", () => {
    const root = render(Checkout, { ...CHECKOUT, headingLevel: 3 });
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header")).toBeNull();
    expect(root.querySelector("h3.block-checkout__summary-title")).not.toBeNull();
    const titled = render(Checkout, {
      ...CHECKOUT,
      title: "Pay",
      headingLevel: 3,
      layout: "stacked",
      "aria-label": "Checkout",
    });
    expect(titled.hasAttribute("aria-labelledby")).toBe(false);
    expect(titled.classList.contains("block-checkout--stacked")).toBe(true);
    expect(titled.querySelector("h4.block-checkout__summary-title")).not.toBeNull();
  });

  it("draws the order's lines: quantity as words, and the total or the price", () => {
    const root = render(Checkout, { ...CHECKOUT, summaryNote: slot("summaryNote") });
    const lines = all(root, "ul.block-checkout__lines > li.block-checkout__line");
    expect(childClasses(lines[0])).toEqual([
      "block-checkout__media",
      "block-checkout__text",
      "block-checkout__money",
    ]);
    expect(childClasses(lines[0]!.querySelector(".block-checkout__text"))).toEqual([
      "block-checkout__line-title",
      "block-checkout__line-description",
      "block-checkout__line-quantity",
      "block-checkout__line-note",
    ]);
    const link = lines[0]!.querySelector<HTMLAnchorElement>(
      "p.block-checkout__line-title > a.block-checkout__link",
    )!;
    expect([link.getAttribute("href"), text(link)]).toEqual(["#meadow", "Meadow print"]);
    expect(text(lines[0]!.querySelector(".block-checkout__line-quantity"))).toBe("Quantity: 2");
    expect(lines[0]!.querySelector("p.block-checkout__money")!.textContent).toBe("$48.00");
    expect(childClasses(lines[1])).toEqual(["block-checkout__text", "block-product__price"]);
    expect(lines[1]!.querySelector(".block-checkout__line-title")!.querySelector("a")).toBeNull();
    const price = lines[1]!.querySelector(".block-product__price--sm.block-checkout__money")!;
    expect(price.querySelector(".block-product__compare")!.textContent).toBe("Was $80.00");
    expect(childClasses(root.querySelector(".block-checkout__summary"))).toEqual([
      "block-checkout__summary-title",
      "block-checkout__lines",
      "block-checkout__summary-note",
      "block-order-summary",
    ]);
    expect(all(root, ".block-order-summary__row")).toHaveLength(3);
    // No lines, no list.
    const bare = render(Checkout, { ...CHECKOUT, lines: undefined, lineQuantityLabel: "x{count}" });
    expect(bare.querySelector(".block-checkout__lines")).toBeNull();
    const worded = render(Checkout, {
      ...CHECKOUT,
      lineQuantityLabel: "x{count}",
      priceLabel: "{price} now",
      compareAtLabel: "{price} before",
    });
    expect(text(worded.querySelector(".block-checkout__line-quantity"))).toBe("x2");
    expect(worded.querySelector(".block-product__compare")!.textContent).toBe("$80.00 before");
  });

  it("draws each group as a fieldset of fields, of radio cards, or of the caller's content", () => {
    const root = render(Checkout, {
      ...CHECKOUT,
      sectionContent: createRawSnippet<[CheckoutSection, number]>((section, index) => ({
        render: () => `<i data-own>${section().id}:${index()}:${section().content}</i>`,
      })),
    });
    const groups = all(root, "form > fieldset.block-checkout__section");
    expect(groups.map((group) => group.getAttribute("data-checkout-section"))).toEqual([
      "contact",
      "delivery",
      "payment",
    ]);
    expect(
      groups.map((group) => text(group.querySelector(":scope > legend.block-checkout__legend"))),
    ).toEqual(["Contact", "Delivery", "Payment"]);
    expect(childClasses(groups[0])).toEqual([
      "block-checkout__legend",
      "block-checkout__section-description",
      "block-checkout__fields",
    ]);
    expect(
      all(groups[0]!, ".block-checkout__fields > .block-checkout__field").map((cell) => [
        cell.getAttribute("data-checkout-field"),
        cell.className,
      ]),
    ).toEqual([
      ["email", "block-checkout__field block-checkout__field--full"],
      ["first", "block-checkout__field block-checkout__field--half"],
    ]);
    const email = input(root, "email");
    expect([email.type, email.name, email.required, email.getAttribute("autocomplete")]).toEqual([
      "email",
      "email",
      true,
      "email",
    ]);
    expect(childClasses(groups[1])).toEqual(["block-checkout__legend", "block-checkout__choices"]);
    const choices = groups[1]!.querySelector(".block-checkout__choices")!;
    expect(choices.getAttribute("data-checkout-field")).toBe("delivery");
    expect(all(choices, "input[type=radio]").map((el) => (el as HTMLInputElement).name)).toEqual([
      "delivery",
      "delivery",
      "delivery",
    ]);
    expect(text(choices)).toContain("Standard");
    expect(text(choices)).toContain("3 to 5 days");
    expect(text(choices)).toContain("Free");
    expect(radio(choices, "drone").disabled).toBe(true);
    expect(childClasses(groups[2])).toEqual(["block-checkout__legend", "block-checkout__content"]);
    expect(text(groups[2]!.querySelector(".block-checkout__content > [data-own]"))).toBe(
      "payment:2:card",
    );
    // The region is there without the snippet, and never a card field.
    const bare = render(Checkout, CHECKOUT);
    expect(bare.querySelector(".block-checkout__content")!.childElementCount).toBe(0);
  });

  it("starts from default values", () => {
    const root = render(Checkout, {
      ...CHECKOUT,
      defaultValues: { email: "a@b.co", delivery: "express" },
    });
    expect(input(root, "email").value).toBe("a@b.co");
    expect(radio(root, "express").checked).toBe(true);
    expect(radio(root, "standard").checked).toBe(false);
  });

  it("validates on submit: an error under each control, focus on the first, and nothing reported", async () => {
    const onCheckoutSubmit = vi.fn();
    const root = render(Checkout, { ...CHECKOUT, onCheckoutSubmit });
    await settle();
    const event = new Event("submit", { bubbles: true, cancelable: true });
    root.querySelector("form")!.dispatchEvent(event);
    flushSync();
    await settle();
    expect(event.defaultPrevented).toBe(true);
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
    expect(text(field(root, "email"))).toContain("This field is required.");
    expect(input(root, "email").getAttribute("aria-invalid")).toBe("true");
    expect(text(field(root, "delivery")).length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(input(root, "email"));
  });

  it("takes its own messages, and drops an error once its control changes", async () => {
    const root = render(Checkout, {
      ...CHECKOUT,
      messages: { required: "Fill this in.", email: "Not an address.", choice: "Pick one." },
    });
    await settle();
    submitForm(root);
    await settle();
    expect(text(field(root, "email"))).toContain("Fill this in.");
    expect(text(field(root, "delivery"))).toContain("Pick one.");
    type(input(root, "email"), "nope");
    await settle();
    expect(text(field(root, "email"))).not.toContain("Fill this in.");
    submitForm(root);
    await settle();
    expect(text(field(root, "email"))).toContain("Not an address.");
    press(radio(root, "express"));
    await settle();
    expect(text(field(root, "delivery"))).not.toContain("Pick one.");
  });

  it("moves focus to the first radio when a choice is the first thing missing", async () => {
    const root = render(Checkout, { ...CHECKOUT, defaultValues: { email: "a@b.co" } });
    await settle();
    submitForm(root);
    await settle();
    expect(document.activeElement).toBe(radio(root, "standard"));
  });

  it("hands over every value, by name, once all are valid", async () => {
    const onCheckoutSubmit = vi.fn();
    const onValuesChange = vi.fn();
    const root = render(Checkout, { ...CHECKOUT, onCheckoutSubmit, onValuesChange });
    await settle();
    type(input(root, "email"), "a@b.co");
    await settle();
    expect(onValuesChange).toHaveBeenLastCalledWith({ email: "a@b.co", first: "", delivery: "" });
    press(radio(root, "standard"));
    await settle();
    expect(onValuesChange).toHaveBeenLastCalledWith({
      email: "a@b.co",
      first: "",
      delivery: "standard",
    });
    submitForm(root);
    await settle();
    expect(onCheckoutSubmit.mock.calls).toEqual([
      [{ email: "a@b.co", first: "", delivery: "standard" }],
    ]);
  });

  it("shows the caller's errors over its own, until the control changes", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    const props = $state<Record<string, any>>({ ...CHECKOUT, errors: { email: "Already used." } });
    app = mount(Checkout, { target, props: props as never });
    flushSync();
    await settle();
    const root = target.firstElementChild as HTMLElement;
    expect(text(field(root, "email"))).toContain("Already used.");
    type(input(root, "email"), "c@d.co");
    await settle();
    expect(text(field(root, "email"))).not.toContain("Already used.");
    // The same errors again are not news; different ones are.
    props.errors = { email: "Already used." };
    flushSync();
    expect(text(field(root, "email"))).not.toContain("Already used.");
    props.errors = { email: "Blocked." };
    flushSync();
    await settle();
    expect(text(field(root, "email"))).toContain("Blocked.");
  });

  it("shows the button busy while submitting, and submits nothing more", async () => {
    const onCheckoutSubmit = vi.fn();
    const root = render(Checkout, {
      ...CHECKOUT,
      status: "submitting",
      defaultValues: { email: "a@b.co", delivery: "standard" },
      onCheckoutSubmit,
    });
    await settle();
    expect(root.querySelector(".block-checkout__submit > button")!.getAttribute("aria-busy")).toBe(
      "true",
    );
    // The fields stay as they are: a provider's element can't be disabled.
    expect(input(root, "email").disabled).toBe(false);
    submitForm(root);
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
  });

  it("shows the error message only for an error, and the terms before it", () => {
    const root = render(Checkout, {
      ...CHECKOUT,
      status: "error",
      errorMessage: slot("errorMessage"),
      terms: slot("terms"),
    });
    expect(childClasses(root.querySelector("form")).slice(3)).toEqual([
      "block-checkout__terms",
      "block-checkout__alert",
      "block-checkout__submit",
    ]);
    const alert = root.querySelector(".block-checkout__alert > .alert")!;
    expect(alert.className).toContain("alert--error");
    expect(slotted(alert, "errorMessage")).not.toBeNull();
    expect(slotted(root.querySelector(".block-checkout__terms")!, "terms")).not.toBeNull();
    const idle = render(Checkout, { ...CHECKOUT, errorMessage: slot("errorMessage") });
    expect(idle.querySelector(".block-checkout__alert")).toBeNull();
    const silent = render(Checkout, { ...CHECKOUT, status: "error" });
    expect(silent.querySelector(".block-checkout__alert")).toBeNull();
  });

  it("folds a choice's price into its label with its own words", () => {
    const root = render(Checkout, { ...CHECKOUT, choiceLabel: "{label} for {price}" });
    expect(text(field(root, "delivery"))).toContain("Express for $9.00");
  });
});

// ── The link override ───────────────────────────────────────────────────────

describe("the link override", () => {
  it("renders titles, the rating and the cart's actions through each block's `link` snippet", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(CommerceLinkOverride, {
      target,
      props: { products: [LAMP, STOOL], lines: LINES, order: ORDER },
    });
    await settle();
    const routed = (selector: string) =>
      all(target!, selector).map((a) => {
        expect(a.hasAttribute("data-router")).toBe(true);
        return a.getAttribute("href");
      });
    // ProductCard alone, and ProductGrid's cards: the linked title.
    expect(routed(":scope > article a")).toEqual(["#routed-lamp"]);
    expect(routed(".block-product-grid a.block-product-card__link")).toEqual(["#routed-lamp"]);
    const title = target.querySelector(":scope > article a")!;
    expect(classNames(title)).toEqual(
      expect.arrayContaining(["btn--link-neutral", "block-product-card__link"]),
    );
    expect(text(title)).toBe("Arc lamp");
    // ProductHeader: the rating, holding its stars and words.
    expect(routed(".block-product-header a")).toEqual(["#routed-reviews"]);
    const rating = target.querySelector(".block-product-header a")!;
    expect(rating.classList.contains("block-product__rating")).toBe(true);
    expect(rating.querySelector(".block-product__stars")).not.toBeNull();
    // Cart: a line's title, and both actions with their intents.
    expect(routed(".block-cart a")).toEqual(["#routed-meadow", "#routed-checkout", "#routed-shop"]);
    expect(classNames(target.querySelector(".block-cart a.block-cart__checkout"))).toEqual(
      expect.arrayContaining(["btn--primary"]),
    );
    expect(classNames(target.querySelector(".block-cart a.block-cart__continue"))).toEqual(
      expect.arrayContaining(["btn--secondary"]),
    );
    // Checkout: a line's title.
    expect(routed(".block-checkout a")).toEqual(["#routed-meadow"]);
    expect(
      target.querySelector(".block-checkout a")!.classList.contains("block-checkout__link"),
    ).toBe(true);
  });
});

// ── Bound and held state ────────────────────────────────────────────────────

describe("bindable state", () => {
  const BOUND = {
    products: PRODUCTS,
    sort: SORT,
    options: OPTIONS,
    groups: GROUPS,
    lines: LINES,
    sections: SECTIONS,
  };
  const bound = (name: string) => target!.querySelector(`[data-bound="${name}"]`)!.textContent;
  const set = (name: string) => press(target!.querySelector(`[data-set="${name}"]`)!);

  it("writes each block's state out to the caller's, and takes the caller's back", async () => {
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(CommerceBound, { target, props: BOUND });
    await settle();
    const header = target.querySelector<HTMLElement>(".block-product-header")!;
    const filters = target.querySelector<HTMLElement>(".block-category-filters")!;
    const checkout = target.querySelector<HTMLElement>(".block-checkout")!;
    const grid = target.querySelector<HTMLElement>(".block-product-grid")!;

    // What the caller holds is what each shows.
    expect(text(grid.querySelector(part("select", "value-text")))).toBe("Newest");
    expect(segment(header, "a2").checked).toBe(true);
    expect(quantityInput(header).value).toBe("2");
    expect(chipLabels(filters)).toEqual(["Coast"]);
    expect(input(checkout, "email").value).toBe("a@b.co");
    expect(sheet()).toBeNull();

    // Out: a change in the block is the caller's state.
    press(swatch(header, "moss"));
    await settle();
    expect(JSON.parse(bound("selection")!)).toEqual({ size: "a2", colour: "moss", frame: "oak" });
    type(quantityInput(header), "4");
    await settle();
    expect(bound("quantity")).toBe("4");
    press(checkbox(filters, "Meadow"));
    await settle();
    expect(JSON.parse(bound("filters")!)).toEqual({ topic: ["coast", "meadow"] });
    type(input(checkout, "email"), "x@y.co");
    await settle();
    expect(JSON.parse(bound("values")!)).toEqual({ email: "x@y.co", first: "", delivery: "" });
    press(target.querySelector("[data-scope='dialog'][data-part='trigger']")!);
    await settle();
    expect(bound("open")).toBe("true");
    expect(sheet()!.getAttribute("data-state")).toBe("open");

    // In: the caller's change is what each shows.
    set("open");
    await settle();
    expect(sheet()?.getAttribute("data-state") ?? "closed").toBe("closed");
    set("sort");
    set("selection");
    set("quantity");
    set("filters");
    set("values");
    await settle();
    await nextFrame();
    expect(text(grid.querySelector(part("select", "value-text")))).toBe("Price");
    expect(segment(header, "a3").checked).toBe(true);
    expect(text(header.querySelector(part("select", "value-text")))).toBe("No frame");
    expect(quantityInput(header).value).toBe("5");
    expect(chipLabels(filters)).toEqual(["Meadow"]);
    expect(checkbox(filters, "Coast").checked).toBe(false);
    expect(input(checkout, "email").value).toBe("c@d.co");
  });

  it("holds what a caller doesn't move, and still reports what was asked for", async () => {
    const onChange = vi.fn();
    target = document.createElement("div");
    document.body.appendChild(target);
    app = mount(CommerceHeld, {
      target,
      props: {
        products: PRODUCTS,
        sort: SORT,
        options: OPTIONS,
        groups: GROUPS,
        sections: SECTIONS,
        onChange,
      },
    });
    await settle();
    const header = target.querySelector<HTMLElement>(".block-product-header")!;
    const filters = target.querySelector<HTMLElement>(".block-category-filters")!;
    const checkout = target.querySelector<HTMLElement>(".block-checkout")!;
    const grid = target.querySelector<HTMLElement>(".block-product-grid")!;

    press(swatch(header, "moss"));
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("selection", {
      size: "a2",
      colour: "moss",
      frame: "oak",
    });
    expect(swatch(header, "sand").checked).toBe(true);
    expect(swatch(header, "moss").checked).toBe(false);
    expect(text(header.querySelector(".block-product-header__option-value"))).toBe("Sand");

    press(segment(header, "a3"));
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("selection", {
      size: "a3",
      colour: "sand",
      frame: "oak",
    });
    expect(segment(header, "a2").checked).toBe(true);
    expect(segment(header, "a3").checked).toBe(false);

    type(quantityInput(header), "4");
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("quantity", 4);
    quantityInput(header).blur();
    await settle();
    await nextFrame();
    expect(quantityInput(header).value).toBe("2");

    press(radio(checkout, "express"));
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("values", {
      email: "a@b.co",
      first: "",
      delivery: "express",
    });
    expect(radio(checkout, "express").checked).toBe(false);

    press(checkbox(filters, "Meadow"));
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("filters", { topic: ["coast", "meadow"] });
    expect(chipLabels(filters)).toEqual(["Coast"]);
    expect(checkbox(filters, "Meadow").checked).toBe(false);

    type(input(checkout, "email"), "x@y.co");
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("values", {
      email: "x@y.co",
      first: "",
      delivery: "",
    });
    expect(input(checkout, "email").value).toBe("a@b.co");

    press(grid.querySelector(part("select", "trigger"))!);
    await settle();
    press(all(document, part("select", "item")).find((el) => text(el) === "Price")!);
    await settle();
    expect(onChange).toHaveBeenLastCalledWith("sort", "price");
    expect(text(grid.querySelector(part("select", "value-text")))).toBe("Newest");
  });
});

// ── Hydration ───────────────────────────────────────────────────────────────

describe("hydration", () => {
  type Spec = { html: string } | { field: string };
  const SLOT = (name: string): Spec => ({ html: `<p data-slot="${name}">${name}</p>` });
  const CASES: {
    name: string;
    block: string;
    component: Component<any>;
    props: Record<string, unknown>;
    snippets?: Record<string, Spec>;
  }[] = [
    {
      name: "ProductCard",
      block: "ProductCard",
      component: ProductCard,
      props: { product: LAMP, addLabel: "Add" },
      snippets: { actions: SLOT("actions") },
    },
    {
      name: "ProductGrid",
      block: "ProductGrid",
      component: ProductGrid,
      props: {
        title: "Prints",
        products: [{ ...LAMP, actions: "save" }, STOOL, VASE],
        addLabel: "Add",
        sort: SORT,
        defaultSortValue: "price",
        countLabel: "3 products",
        announceCount: true,
      },
      snippets: {
        productActions: { field: "actions" },
        toolbar: SLOT("toolbar"),
        footer: SLOT("footer"),
      },
    },
    {
      name: "ProductHeader",
      block: "ProductHeader",
      component: ProductHeader,
      props: {
        ...HEADER,
        images: IMAGES,
        options: OPTIONS,
        defaultSelection: { colour: "moss" },
        rating: { value: 4.5, count: 12 },
        ratingHref: "#reviews",
        badges: [{ label: "New" }],
        stock: "In stock",
      },
      snippets: { actions: SLOT("actions"), details: SLOT("details"), children: SLOT("children") },
    },
    {
      name: "CategoryFilters",
      block: "CategoryFilters",
      component: CategoryFilters,
      props: {
        title: "Filters",
        groups: GROUPS,
        triggerLabel: "Filters",
        applyLabel: "Show results",
        clearLabel: "Clear all",
        defaultValue: { topic: ["coast"], price: [20, 60] },
        resultsLabel: "12 products",
      },
      snippets: { children: SLOT("children") },
    },
    {
      name: "Cart",
      block: "Cart",
      component: Cart,
      props: { ...PAGE, summary: SUMMARY, continueLabel: "Keep shopping", statusLabel: "" },
      snippets: { note: SLOT("note"), footer: SLOT("footer") },
    },
    {
      name: "Cart, a closed drawer",
      block: "Cart",
      component: Cart,
      props: { title: "Your cart", lines: LINES, checkoutLabel: "Checkout" },
    },
    {
      name: "Checkout",
      block: "Checkout",
      component: Checkout,
      props: { ...CHECKOUT, title: "Checkout", defaultValues: { email: "a@b.co" } },
      snippets: { sectionContent: { field: "content" }, terms: SLOT("terms") },
    },
  ];
  const ROOT = ".block-section, .block-product-card, .block-category-filters";

  let bodies: string[] = [];
  beforeAll(() => {
    const json = execFileSync(
      process.execPath,
      [
        "src/lib/ssr-render.fixture.mjs",
        JSON.stringify(CASES.map(({ component: _c, name: _n, ...rest }) => rest)),
      ],
      { cwd: process.cwd(), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
    );
    bodies = JSON.parse(json);
  }, 120_000);

  const body = (name: string) => bodies[CASES.findIndex((entry) => entry.name === name)]!;

  const clientSnippets = (snippets: Record<string, Spec> = {}) =>
    Object.fromEntries(
      Object.entries(snippets).map(([name, spec]) => [
        name,
        createRawSnippet((item: () => Record<string, unknown>) => ({
          render: () => ("html" in spec ? spec.html : `<i>${item()[spec.field]}</i>`),
        })),
      ]),
    );

  /**
   * Markup less what zag rewrites once its machine starts: inline styles (a
   * measured indicator's variables), the `data-ssr` flag it drops, and what a
   * Carousel learns once it is running (its slides' tab stop, and that jsdom,
   * which lays nothing out, has nowhere to go next). Svelte moves a native
   * radio's `checked` from the attribute to the property as it hydrates.
   */
  const normalized = (html: string) => {
    const scratch = document.createElement("div");
    scratch.innerHTML = strip(html);
    for (const el of scratch.querySelectorAll("[style], [data-ssr]")) {
      el.removeAttribute("style");
      el.removeAttribute("data-ssr");
    }
    for (const el of scratch.querySelectorAll('[data-scope="carousel"]')) {
      el.removeAttribute("tabindex");
      el.removeAttribute("disabled");
    }
    for (const el of scratch.querySelectorAll(".block-product-header__swatch-input")) {
      el.removeAttribute("checked");
    }
    return scratch.innerHTML;
  };

  /** Hydrates a case's server markup, failing on any warning but a missing icon set. */
  async function hydrated(name: string, extra: Record<string, unknown> = {}) {
    const { component, props, snippets } = CASES.find((entry) => entry.name === name)!;
    target = document.createElement("div");
    target.innerHTML = body(name);
    document.body.appendChild(target);
    const before = target.innerHTML;
    const root = target.querySelector<HTMLElement>(ROOT);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      app = hydrate(component, {
        target,
        props: { ...props, ...clientSnippets(snippets), ...extra },
      });
      flushSync();
      await settle();
      // The package has no icon set to register (they're the app's optional
      // peers), so the glyphs warn on both sides alike; anything else fails.
      const unregistered = /no icon set registered/;
      expect(warn.mock.calls.map(String).filter((call) => !unregistered.test(call))).toEqual([]);
      expect(error.mock.calls.map(String)).toEqual([]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    // Adopted, not rebuilt.
    expect(target.querySelector(ROOT)).toBe(root);
    return { root: root!, before };
  }

  it.each(CASES.map((entry) => entry.name))(
    "hydrates %s's server markup without a mismatch, adopting its elements",
    async (name) => {
      const { before } = await hydrated(name);
      expect(normalized(target!.innerHTML)).toBe(normalized(before));
    },
  );

  it("keeps the chosen swatch checked through hydration", async () => {
    expect(body("ProductHeader")).toMatch(/type="radio" name="colour" value="moss" checked/);
    const { root } = await hydrated("ProductHeader");
    expect(swatch(root, "moss").checked).toBe(true);
    expect(swatch(root, "sand").checked).toBe(false);
  });

  it("renders on the server what only a change fills or opens as empty or absent", () => {
    // Live regions start empty.
    expect(body("CategoryFilters")).toMatch(
      /<p class="block-category-filters__status" role="status"><\/p>/,
    );
    expect(body("Cart")).toMatch(/<p class="block-cart__status" role="status"><\/p>/);
    // Neither Sheet's content is in the markup, and a closed drawer is nothing at all.
    expect(body("CategoryFilters")).not.toContain("block-category-filters__sheet");
    expect(body("CategoryFilters")).not.toContain('data-part="content"');
    expect(strip(body("Cart, a closed drawer")).trim()).toBe("");
    // The count is announced only because it was asked to be.
    expect(body("ProductGrid")).toMatch(/block-product-grid__count[^>]*role="status"/);
  });

  it("is interactive once hydrated", async () => {
    const onProductAdd = vi.fn();
    const grid = await hydrated("ProductGrid", { onProductAdd });
    press(grid.root.querySelector(".block-product-card__add")!);
    expect(onProductAdd.mock.calls).toEqual([["lamp"]]);
  });

  it("is interactive once hydrated, with the filters and the form too", async () => {
    const onFiltersChange = vi.fn();
    const filters = await hydrated("CategoryFilters", { onFiltersChange });
    press(checkbox(filters.root, "Meadow"));
    await settle();
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      topic: ["coast", "meadow"],
      price: [20, 60],
    });
    expect(chipLabels(filters.root)).toEqual(["Coast", "Meadow", "$20 – $60"]);
    press(filters.root.querySelector(".block-category-filters__trigger")!);
    await settle();
    expect(sheet()!.classList.contains("block-category-filters__sheet")).toBe(true);
  });

  it("validates a hydrated checkout", async () => {
    const onCheckoutSubmit = vi.fn();
    const checkout = await hydrated("Checkout", { onCheckoutSubmit });
    submitForm(checkout.root);
    await settle();
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(radio(checkout.root, "standard"));
  });
});
