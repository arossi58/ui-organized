/**
 * ProductCard, ProductGrid, ProductHeader, CategoryFilters, Cart and Checkout
 * in jsdom, from the built package, for the reason blocks.spec.ts gives.
 *
 * The parity cases compare each block's markup with React's element for
 * element; these cover what they don't: defaults and every value of each
 * input, slots coming and going, the link overrides, the state each block
 * keeps (a selection, a quantity, the filters, a drawer, a form's values and
 * errors), its outputs, what only happens once the block is on the page, and
 * how a caller names a section.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioButton, registerIconSet } from "@ui-organized/angular";
import {
  blockCartStyles,
  blockCategoryFiltersStyles,
  blockCheckoutStyles,
  blockProductCardStyles,
  blockProductGridStyles,
  blockProductHeaderStyles,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  UioCart,
  UioCartActions,
  UioCartEmpty,
  UioCartFooter,
  UioCartNote,
  UioCartTrigger,
  UioCategoryFilters,
  UioCategoryFiltersContent,
  UioCheckout,
  UioCheckoutActions,
  UioCheckoutErrorMessage,
  UioCheckoutSectionContent,
  UioCheckoutSummaryNote,
  UioCheckoutTerms,
  UioProductCard,
  UioProductCardActions,
  UioProductGrid,
  UioProductGridActions,
  UioProductGridFooter,
  UioProductGridNoProducts,
  UioProductGridProductActions,
  UioProductGridToolbar,
  UioProductHeader,
  UioProductHeaderActions,
  UioProductHeaderContent,
  UioProductHeaderDetails,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

// A stand-in icon library: every glyph the library's controls draw resolves to
// the same mark. An Icon with nothing registered renders nothing.
const GLYPH = `<svg data-glyph=""></svg>`;
const anyGlyph = new Proxy({}, { get: () => GLYPH, has: () => true }) as Record<string, string>;
registerIconSet({
  library: "lucide",
  outline: anyGlyph,
  solid: anyGlyph,
  svgProps: (size: number) => ({ "data-size": size }),
});

const server = globalThis as { ngServerMode?: boolean };

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  // A Sheet and a Select's list are portalled to the body; don't let one outlive its test.
  document.body.innerHTML = "";
  delete server.ngServerMode;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const IMPORTS = [
  UioButton,
  UioBlockLink,
  UioBlockLinkButton,
  UioCart,
  UioCartActions,
  UioCartEmpty,
  UioCartFooter,
  UioCartNote,
  UioCartTrigger,
  UioCategoryFilters,
  UioCategoryFiltersContent,
  UioCheckout,
  UioCheckoutActions,
  UioCheckoutErrorMessage,
  UioCheckoutSectionContent,
  UioCheckoutSummaryNote,
  UioCheckoutTerms,
  UioProductCard,
  UioProductCardActions,
  UioProductGrid,
  UioProductGridActions,
  UioProductGridFooter,
  UioProductGridNoProducts,
  UioProductGridProductActions,
  UioProductGridToolbar,
  UioProductHeader,
  UioProductHeaderActions,
  UioProductHeaderContent,
  UioProductHeaderDetails,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output or `(click)` can
 * push to. Queries run on the whole document, where a Sheet's content goes.
 * With `before: "mount"` Angular renders as a server does: nothing that waits
 * for the page to load has run.
 */
async function render(
  template: string,
  init: Record<string, unknown> = {},
  options: { before?: "mount" } = {},
) {
  if (options.before === "mount") server.ngServerMode = true;

  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    root: fixture.nativeElement as HTMLElement,
    log: fixture.componentInstance.log,
    v: fixture.componentInstance.v,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
    /** What a person typing does: the value, then the event the control listens for. */
    async type(target: HTMLElement, value: string) {
      (target as HTMLInputElement).value = value;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    },
    async submit(form: HTMLElement) {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await settle();
    },
  };
}

const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
/** `el` carries these classes, among others. */
const expectHasClasses = (el: Element, classes: string) =>
  expect([...el.classList]).toEqual(expect.arrayContaining(classSet(classes)));
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
/** The element a section is named by. */
const labelOf = (host: Element) => {
  const id = host.getAttribute("aria-labelledby");
  return id ? document.getElementById(id) : null;
};
const checked = (inputs: HTMLElement[]) =>
  inputs.map((input) => (input as HTMLInputElement).checked);

const PICTURE = { src: "/planter.png", alt: "A clay planter", width: 800, height: 800 };
const PLANTER = {
  id: "planter",
  title: "Clay planter",
  href: "/products/planter",
  description: "Hand thrown.",
  image: PICTURE,
  price: { amount: "$24", compareAt: "$32", note: "per pot" },
  rating: { value: 4.4, count: 128 },
  badges: [{ label: "New", variant: "brand" }, { label: "Sale" }],
  stock: "In stock",
};
const TROWEL = { id: "trowel", title: "Trowel", price: { amount: "$12" } };
const SOLD = { id: "can", title: "Watering can", price: { amount: "$30" }, unavailable: true };

// ── ProductCard ─────────────────────────────────────────────────────────────

describe("UioProductCard", () => {
  it("renders React's defaults: stacked, square, an h3, no button", async () => {
    const { el } = await render(`<article uioProductCard [product]="v.product()"></article>`, {
      product: TROWEL,
    });
    const host = el("article");
    expectHasClasses(
      host,
      blockProductCardStyles({
        layout: "stacked",
        aspectRatio: "square",
        linked: false,
        media: false,
      }),
    );
    const title = el(".block-product-card__title");
    expect(title.tagName).toBe("H3");
    expect(text(title)).toBe("Trowel");
    expect(title.querySelector("a")).toBeNull();
    expect(text(el(".block-product__amount"))).toBe("$12");
    expect(
      el(
        ".block-product-card__media, .block-product-card__badges, .block-product-card__description, " +
          ".block-product__stars, .block-product__compare, .block-product__note, " +
          ".block-product-card__stock, .block-product-card__actions",
      ),
    ).toBeNull();
  });

  it("draws everything a product has, and says each amount and the rating in words", async () => {
    const { el, all } = await render(`<article uioProductCard [product]="v.product()"></article>`, {
      product: PLANTER,
    });
    expectHasClasses(el("article"), blockProductCardStyles({ linked: true, media: true }));
    const image = el("img.block-product-card__image");
    expect(image.getAttribute("src")).toBe("/planter.png");
    expect(image.getAttribute("alt")).toBe("A clay planter");
    expect(image.getAttribute("width")).toBe("800");
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(all(".block-product-card__badges .tag").map(text)).toEqual(["New", "Sale"]);
    expectHasClasses(all(".block-product-card__badges .tag")[0]!, "tag--brand");
    expectHasClasses(all(".block-product-card__badges .tag")[1]!, "tag--neutral");
    const link = el(".block-product-card__title a");
    expect(link.getAttribute("href")).toBe("/products/planter");
    expect(text(link)).toBe("Clay planter");
    expectHasClasses(link, "block-product-card__link");
    expect(text(el(".block-product-card__description"))).toBe("Hand thrown.");
    expect(text(el(".block-product__amount"))).toBe("Now $24");
    expect(text(el("s.block-product__compare"))).toBe("Was $32");
    expect(text(el(".block-product__note"))).toBe("per pot");
    expect(text(el(".block-product-card__stock"))).toBe("In stock");
    const stars = el(".block-product__stars");
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert")).toBe(true);
    expect(text(el(".block-product__rating .block-product__sr"))).toBe("4.4 out of 5 stars");
    expect(el(".block-product__reviews").getAttribute("aria-hidden")).toBe("true");
    expect(text(el(".block-product__reviews"))).toBe("128");
    expect(text(all(".block-product__rating .block-product__sr")[1])).toBe("Reviews: 128");
  });

  it("takes layout, aspectRatio, headingLevel and the four labels", async () => {
    const { el, all, set } = await render(
      `<article uioProductCard [product]="v.product()" [layout]="v.layout()" [aspectRatio]="v.ratio()"
         [headingLevel]="v.level()" ratingLabel="{value} of {max}" reviewsLabel="{count} reviews"
         compareAtLabel="{price} before" priceLabel="{price}"></article>`,
      { product: PLANTER, layout: "row", ratio: "portrait", level: 2 },
    );
    expectHasClasses(
      el("article"),
      blockProductCardStyles({ layout: "row", aspectRatio: "portrait" }),
    );
    expect(el(".block-product-card__title").tagName).toBe("H2");
    expect(all(".block-product__rating .block-product__sr").map(text)).toEqual([
      "4.4 of 5",
      "128 reviews",
    ]);
    // A label that is the amount alone adds no words to it.
    expect(text(el(".block-product__amount"))).toBe("$24");
    expect(el(".block-product__amount .block-product__sr")).toBeNull();
    expect(text(el("s.block-product__compare"))).toBe("$32 before");
    await set("ratio", "landscape");
    await set("layout", "stacked");
    expectHasClasses(
      el("article"),
      blockProductCardStyles({ layout: "stacked", aspectRatio: "landscape" }),
    );
    for (const level of [1, 4, 5, 6]) {
      await set("level", level);
      expect(el(".block-product-card__title").tagName).toBe(`H${level}`);
    }
  });

  it("adds by the product's id, from a button described by the title", async () => {
    const { el, log, click, set } = await render(
      `<article uioProductCard [product]="v.product()" addLabel="Add to cart"
         [unavailableLabel]="v.sold()" [adding]="v.adding()" (productAdd)="log.push($event)"></article>`,
      { product: TROWEL, sold: undefined, adding: false },
    );
    const add = () => el("button.block-product-card__add");
    expect(text(add())).toBe("Add to cart");
    expect(add().getAttribute("aria-describedby")).toBe(el(".block-product-card__title").id);
    await click(add());
    expect(log).toEqual(["trowel"]);
    // Busy: it says so and swallows a press.
    await set("adding", true);
    expect(add().getAttribute("aria-busy")).toBe("true");
    await click(add());
    expect(log).toEqual(["trowel"]);
    // Unavailable: disabled, under the add label unless it has its own.
    await set("product", SOLD);
    expect((add() as HTMLButtonElement).disabled).toBe(true);
    expect(add().hasAttribute("aria-busy")).toBe(false);
    expect(text(add())).toBe("Add to cart");
    await set("sold", "Sold out");
    expect(text(add())).toBe("Sold out");
    await click(add());
    expect(log).toEqual(["trowel"]);
  });

  it("puts the actions slot beside the add button, or alone, and takes it away", async () => {
    const { el, set } = await render(
      `<article uioProductCard [product]="v.product()" [addLabel]="v.add()">
         @if (v.slot()) { <button uioProductCardActions id="save">Save</button> }
       </article>`,
      { product: TROWEL, add: undefined, slot: true },
    );
    expect(el(".block-product-card__actions > .block-product-card__extra > #save")).not.toBeNull();
    expect(el(".block-product-card__add")).toBeNull();
    await set("add", "Add");
    expect(el(".block-product-card__actions > .block-product-card__add")).not.toBeNull();
    await set("slot", false);
    expect(el(".block-product-card__extra")).toBeNull();
    await set("add", undefined);
    expect(el(".block-product-card__actions")).toBeNull();
  });

  it("takes the title's link through ng-template[uioBlockLink]", async () => {
    const { el } = await render(
      `<article uioProductCard [product]="v.product()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </article>`,
      { product: PLANTER },
    );
    const link = el(".block-product-card__title a");
    expect(link.getAttribute("href")).toBe("/app/products/planter");
    expectHasClasses(link, "router block-product-card__link");
    expect(text(link)).toBe("Clay planter");
  });
});

// ── ProductGrid ─────────────────────────────────────────────────────────────

const SECTION = "block-section block-section--default block-section--padding-md";
const SORT = {
  label: "Sort by",
  options: [
    { value: "new", label: "Newest" },
    { value: "price", label: "Price" },
  ],
};
/** Pick an option of the one open Select by its text. */
async function pick(
  ui: { all: (s: string) => HTMLElement[]; click: (el: HTMLElement) => Promise<void> },
  trigger: HTMLElement,
  label: string,
) {
  await ui.click(trigger);
  const option = ui.all('[role="option"]').find((item) => text(item) === label);
  expect(option, `no option "${label}"`).toBeDefined();
  await ui.click(option!);
}

describe("UioProductGrid", () => {
  it("renders React's defaults: a three-column list of h3 cards under an h2", async () => {
    const { el, all } = await render(
      `<section uioProductGrid title="Planters" [products]="v.products()"></section>`,
      { products: [PLANTER, TROWEL] },
    );
    const host = el("section");
    expectHasClasses(host, `${SECTION} ${blockProductGridStyles({ variant: "grid" })}`);
    expect(text(labelOf(host))).toBe("Planters");
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    const list = el("ul.block-product-grid__list");
    expectHasClasses(list, "block-grid block-grid--cols-3");
    expect(all("li.block-product-grid__item > article").length).toBe(2);
    expect(all(".block-product-card__title").map((t) => t.tagName)).toEqual(["H3", "H3"]);
    expect(el(".block-product-grid__toolbar, .block-product-grid__footer, button")).toBeNull();
  });

  it("takes variant, columns, aspectRatio, the heading and the section's axes", async () => {
    const { el, all, set } = await render(
      `<section uioProductGrid [title]="v.title()" eyebrow="Shop" description="For every sill."
         [headingLevel]="v.level()" [products]="v.products()" [variant]="v.variant()"
         [columns]="v.columns()" aspectRatio="portrait" tone="subtle" padding="sm" width="md"
         [attr.aria-label]="v.name()"></section>`,
      {
        products: [PLANTER],
        title: "Planters",
        level: 3,
        variant: "grid",
        columns: 4,
        name: undefined,
      },
    );
    const host = el("section");
    expectHasClasses(host, "block-section--subtle block-section--padding-sm");
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(text(el(".section-header"))).toContain("Shop");
    expect(text(el(".section-header"))).toContain("For every sill.");
    expectHasClasses(el(".block-product-grid__list"), "block-grid--cols-4");
    expect(el(".block-product-card__title").tagName).toBe("H4");
    expectHasClasses(el("article"), blockProductCardStyles({ aspectRatio: "portrait" }));
    await set("columns", 2);
    expectHasClasses(el(".block-product-grid__list"), "block-grid--cols-2");
    await set("variant", "list");
    expectHasClasses(host, blockProductGridStyles({ variant: "list" }));
    expect(el(".block-product-grid__list").classList.contains("block-grid")).toBe(false);
    expectHasClasses(
      el("article"),
      blockProductCardStyles({ layout: "row", aspectRatio: "portrait", linked: true, media: true }),
    );
    // Without a title there's no heading, and a product's title takes its level.
    await set("title", undefined);
    expect(el(".section-header")).toBeNull();
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".block-product-card__title").tagName).toBe("H3");
    await set("name", "Products");
    expect(host.getAttribute("aria-label")).toBe("Products");
    await set("title", "Planters");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(all("h3").length).toBe(1);
  });

  it("passes the add button to each card, and marks the one being added", async () => {
    const { all, log, click, set } = await render(
      `<section uioProductGrid [products]="v.products()" addLabel="Add" unavailableLabel="Sold out"
         [addingId]="v.adding()" (productAdd)="log.push($event)"></section>`,
      { products: [PLANTER, TROWEL, SOLD], adding: undefined },
    );
    const buttons = () => all("button.block-product-card__add");
    expect(buttons().map(text)).toEqual(["Add", "Add", "Sold out"]);
    await click(buttons()[1]!);
    expect(log).toEqual(["trowel"]);
    await set("adding", "planter");
    expect(buttons().map((b) => b.getAttribute("aria-busy"))).toEqual(["true", null, null]);
    await click(buttons()[0]!);
    expect(log).toEqual(["trowel"]);
  });

  it("shows the count as plain text, or as a live region when asked", async () => {
    const { el, set } = await render(
      `<section uioProductGrid [products]="v.products()" [countLabel]="v.count()"
         [announceCount]="v.announce()"></section>`,
      { products: [TROWEL], count: "1 product", announce: false },
    );
    const count = () => el(".block-product-grid__toolbar > p.block-product-grid__count");
    expect(text(count())).toBe("1 product");
    expect(count().hasAttribute("role")).toBe(false);
    expect(el(".block-product-grid__tools")).toBeNull();
    await set("announce", true);
    expect(count().getAttribute("role")).toBe("status");
    await set("count", undefined);
    expect(el(".block-product-grid__toolbar")).toBeNull();
  });

  it("keeps the chosen order itself, starting from defaultSortValue, and reports it", async () => {
    const ui = await render(
      `<section uioProductGrid [products]="v.products()" [sort]="v.sort()" defaultSortValue="new"
         (sortChange)="log.push($event)"></section>`,
      { products: [TROWEL], sort: SORT },
    );
    const trigger = () => ui.el(".block-product-grid__sort .select-field__trigger");
    expect(text(trigger())).toBe("Newest");
    await pick(ui, trigger(), "Price");
    expect(ui.log).toEqual(["price"]);
    expect(text(trigger())).toBe("Price");
  });

  it("holds a bound sortValue until the caller changes it", async () => {
    const ui = await render(
      `<section uioProductGrid [products]="v.products()" [sort]="v.sort()" [sortValue]="v.value()"
         (sortChange)="log.push($event)"></section>`,
      { products: [TROWEL], sort: SORT, value: "new" },
    );
    const trigger = () => ui.el(".block-product-grid__sort .select-field__trigger");
    await pick(ui, trigger(), "Price");
    expect(ui.log).toEqual(["price"]);
    expect(text(trigger())).toBe("Newest");
    await ui.set("value", "price");
    expect(text(trigger())).toBe("Price");
  });

  it("renders each slot only when it's given, and the empty slot only with no products", async () => {
    const { el, set } = await render(
      `<section uioProductGrid title="Planters" [products]="v.products()">
         @if (v.slots()) { <a uioProductGridActions id="all">All</a> }
         @if (v.slots()) { <div uioProductGridToolbar id="tools">Tools</div> }
         @if (v.slots()) { <p uioProductGridNoProducts id="none">Nothing here.</p> }
         @if (v.slots()) { <div uioProductGridFooter id="more">More</div> }
       </section>`,
      { products: [TROWEL], slots: true },
    );
    expect(el(".section-header__actions > #all")).not.toBeNull();
    expect(
      el(
        ".block-product-grid__toolbar .block-product-grid__tools > .block-product-grid__toolbar-slot > #tools",
      ),
    ).not.toBeNull();
    expect(el(".block-product-grid__footer > #more")).not.toBeNull();
    expect(el(".block-product-grid__empty")).toBeNull();
    await set("products", []);
    expect(el(".block-product-grid__empty > #none")).not.toBeNull();
    expect(el(".block-product-grid__list")).toBeNull();
    await set("slots", false);
    expect(
      el(
        ".block-product-grid__empty, .block-product-grid__toolbar, .block-product-grid__footer, " +
          ".section-header__actions",
      ),
    ).toBeNull();
  });

  it("renders the product-actions template for the products that have actions", async () => {
    const { all, el } = await render(
      `<section uioProductGrid [products]="v.products()">
         <ng-template uioProductGridProductActions let-product let-index="index">
           <button class="save">{{ index }}: {{ product.actions }}</button>
         </ng-template>
       </section>`,
      { products: [TROWEL, { ...PLANTER, actions: "Save" }] },
    );
    expect(all(".save").map(text)).toEqual(["1: Save"]);
    expect(el("article:has(.save) .block-product-card__extra .save")).not.toBeNull();
    expect(all("article")[0]!.querySelector(".block-product-card__actions")).toBeNull();
  });

  it("passes its ng-template[uioBlockLink] to every card", async () => {
    const { all } = await render(
      `<section uioProductGrid [products]="v.products()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      { products: [PLANTER, { ...TROWEL, href: "/products/trowel" }] },
    );
    expect(all(".block-product-card__title a.router").map((a) => a.getAttribute("href"))).toEqual([
      "/app/products/planter",
      "/app/products/trowel",
    ]);
  });
});

// ── ProductHeader ───────────────────────────────────────────────────────────

const IMAGES = [
  { src: "/a.png", alt: "Front" },
  { src: "/b.png", alt: "Side" },
  { src: "/c.png", alt: "Back" },
];
const OPTIONS = [
  {
    name: "size",
    label: "Size",
    values: [
      { value: "s", label: "Small" },
      { value: "m", label: "Medium" },
      { value: "l", label: "Large", disabled: true },
    ],
  },
  {
    name: "colour",
    label: "Colour",
    type: "swatch",
    values: [
      { value: "clay", label: "Clay", color: "#b4532a" },
      { value: "sage", label: "Sage", color: "#8a9a5b" },
    ],
  },
  {
    name: "saucer",
    label: "Saucer",
    type: "select",
    values: [
      { value: "with", label: "With a saucer" },
      { value: "without", label: "Without" },
    ],
  },
];
const HEADER = `title="Clay planter" addLabel="Add to cart" quantityLabel="Quantity" [price]="v.price()"`;
const quantityInput = (el: (s: string) => HTMLElement) =>
  el(".block-product-header__quantity input") as HTMLInputElement;

describe("UioProductHeader", () => {
  it("renders React's defaults: an h1, the price, a quantity of 1 and the add button", async () => {
    const { el } = await render(`<section uioProductHeader ${HEADER}></section>`, {
      price: { amount: "$24" },
    });
    const host = el("section");
    expectHasClasses(host, `${SECTION} ${blockProductHeaderStyles({ mediaPosition: "start" })}`);
    expect(text(labelOf(host))).toBe("Clay planter");
    expect(labelOf(host)?.closest("h1")).not.toBeNull();
    expect(text(el(".block-product__price .block-product__amount"))).toBe("$24");
    expect(quantityInput(el).value).toBe("1");
    const add = el("form.block-product-header__buy button.block-product-header__add");
    expect(add.getAttribute("type")).toBe("submit");
    expect(text(add)).toBe("Add to cart");
    expect(
      el(
        ".block-product-header__media, .block-product-header__badges, .block-product__rating, " +
          ".block-product-header__stock, .block-product-header__options, " +
          ".block-product-header__details, .block-product-header__extra",
      ),
    ).toBeNull();
  });

  it("takes the heading, mediaPosition, badges, stock and the labels", async () => {
    const { el, all, set } = await render(
      `<section uioProductHeader ${HEADER} eyebrow="Planters" description="Hand thrown."
         [headingLevel]="v.level()" [mediaPosition]="v.position()" [badges]="v.badges()"
         stock="In stock" [rating]="v.rating()" ratingLabel="{value}/{max}" reviewsLabel="{count} reviews"
         compareAtLabel="was {price}" priceLabel="now {price}" [attr.aria-label]="v.name()"></section>`,
      {
        price: { amount: "$24", compareAt: "$32" },
        level: 2,
        position: "end",
        badges: [{ label: "New", variant: "success" }],
        rating: { value: 3, max: 10, count: 7 },
        name: undefined,
      },
    );
    const host = el("section");
    expectHasClasses(host, blockProductHeaderStyles({ mediaPosition: "end" }));
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    expect(text(el(".section-header"))).toContain("Planters");
    expect(text(el(".section-header"))).toContain("Hand thrown.");
    expect(all(".block-product-header__badge .tag").map(text)).toEqual(["New"]);
    expectHasClasses(el(".block-product-header__badge .tag"), "tag--success");
    expect(text(el(".block-product-header__stock"))).toBe("In stock");
    expect(all(".block-product__rating .block-product__sr").map(text)).toEqual([
      "3/10",
      "7 reviews",
    ]);
    expect(text(el(".block-product__amount"))).toBe("now $24");
    expect(text(el(".block-product__compare"))).toBe("was $32");
    await set("position", "start");
    expectHasClasses(host, blockProductHeaderStyles({ mediaPosition: "start" }));
    await set("name", "The planter");
    expect(host.getAttribute("aria-label")).toBe("The planter");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("shows one image plainly, and several as a carousel with thumbnails", async () => {
    const { el, all, click, set } = await render(
      `<section uioProductHeader ${HEADER} [images]="v.images()" galleryLabel="Pictures"
         imageLabel="Picture {index} of {count}"></section>`,
      { price: { amount: "$24" }, images: [IMAGES[0]] },
    );
    expect(el(".block-product-header__media > img.block-product-header__image")).not.toBeNull();
    expect(el(".block-product-header__carousel, .block-product-header__thumbs")).toBeNull();
    await set("images", IMAGES);
    expect(el(".block-product-header__carousel").getAttribute("aria-label")).toBe("Pictures");
    expect(
      all(".block-product-header__carousel img.block-product-header__image").map((i) =>
        i.getAttribute("alt"),
      ),
    ).toEqual(["Front", "Side", "Back"]);
    const thumbs = () => all(".block-product-header__thumb-button");
    expect(thumbs().map((t) => t.getAttribute("aria-label"))).toEqual([
      "Picture 1 of 3",
      "Picture 2 of 3",
      "Picture 3 of 3",
    ]);
    expect(all(".block-product-header__thumb-image").map((i) => i.getAttribute("alt"))).toEqual([
      "",
      "",
      "",
    ]);
    expect(thumbs().map((t) => t.getAttribute("aria-current"))).toEqual(["true", null, null]);
    await click(thumbs()[2]!);
    expect(thumbs().map((t) => t.getAttribute("aria-current"))).toEqual([null, null, "true"]);
    await set("images", []);
    expect(el(".block-product-header__media")).toBeNull();
  });

  it("draws the rating as a link where it leads somewhere, through the link override too", async () => {
    const { el, all, set } = await render(
      `<section uioProductHeader ${HEADER} [rating]="v.rating()" [ratingHref]="v.href()">
         @if (v.router()) {
           <ng-template uioBlockLink let-link>
             <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
           </ng-template>
         }
       </section>`,
      {
        price: { amount: "$24" },
        rating: { value: 4.5, count: 12 },
        href: undefined,
        router: false,
      },
    );
    expect(el("div.block-product__rating .block-product__stars")).not.toBeNull();
    expect(el("a.block-product__rating")).toBeNull();
    await set("href", "#reviews");
    // One rating, and it is the link.
    expect(all(".block-product__rating").length).toBe(1);
    const link = el("a.block-product__rating");
    expect(link.getAttribute("href")).toBe("#reviews");
    expect(link.querySelector(".block-product__stars")).not.toBeNull();
    expect(text(link.querySelector(".block-product__sr"))).toBe("4.5 out of 5 stars");
    expect(text(link.querySelector(".block-product__reviews"))).toBe("12");
    await set("router", true);
    expect(el("a.block-product__rating.router").getAttribute("href")).toBe("/app#reviews");
    expect(all(".block-product__rating").length).toBe(1);
  });

  it("draws each kind of option, on the first value it can take", async () => {
    const { el, all } = await render(
      `<section uioProductHeader ${HEADER} [options]="v.options()"></section>`,
      { price: { amount: "$24" }, options: OPTIONS },
    );
    const options = all(".block-product-header__option");
    expect(options.map((o) => o.className.match(/option--(\w+)/)?.[1])).toEqual([
      "button",
      "swatch",
      "select",
    ]);
    // Buttons: a SegmentedControl named by the option, its visible label for the eye.
    expect(options[0]!.querySelector("p")!.getAttribute("aria-hidden")).toBe("true");
    expect(checked(all(".block-product-header__option--button input"))).toEqual([
      true,
      false,
      false,
    ]);
    // Swatches: native radios in a group named by the label, the value beside it.
    const group = el(".block-product-header__swatches");
    expect(group.getAttribute("role")).toBe("radiogroup");
    expect(text(document.getElementById(group.getAttribute("aria-labelledby")!))).toBe("Colour");
    expect(text(el(".block-product-header__option-value"))).toBe("Clay");
    const swatches = all("input.block-product-header__swatch-input") as HTMLInputElement[];
    expect(swatches.map((s) => [s.name, s.value, s.checked])).toEqual([
      ["colour", "clay", true],
      ["colour", "sage", false],
    ]);
    expect(
      all(".block-product-header__swatch-chip").map((chip) =>
        chip.style.getPropertyValue("--block-product-header-swatch"),
      ),
    ).toEqual(["#b4532a", "#8a9a5b"]);
    expect(all(".block-product-header__swatch .block-product__sr").map(text)).toEqual([
      "Clay",
      "Sage",
    ]);
    expect(text(el(".block-product-header__option--select .select-field__trigger"))).toBe(
      "With a saucer",
    );
  });

  it("keeps the selection itself, from defaultSelection, and reports the whole of it", async () => {
    const ui = await render(
      `<section uioProductHeader ${HEADER} [options]="v.options()" [defaultSelection]="v.first()"
         (selectionChange)="log.push($event)" (addToCart)="log.push($event)"></section>`,
      { price: { amount: "$24" }, options: OPTIONS, first: { size: "m", colour: "sage" } },
    );
    const sizes = () => ui.all(".block-product-header__option--button input");
    const swatches = () => ui.all("input.block-product-header__swatch-input");
    expect(checked(sizes())).toEqual([false, true, false]);
    expect(checked(swatches())).toEqual([false, true]);
    await ui.click(swatches()[0]!);
    expect(ui.log).toEqual([{ size: "m", colour: "clay", saucer: "with" }]);
    expect(text(ui.el(".block-product-header__option-value"))).toBe("Clay");
    await ui.click(sizes()[0]!);
    expect(ui.log[1]).toEqual({ size: "s", colour: "clay", saucer: "with" });
    await pick(
      ui,
      ui.el(".block-product-header__option--select .select-field__trigger"),
      "Without",
    );
    expect(ui.log[2]).toEqual({ size: "s", colour: "clay", saucer: "without" });
    await ui.submit(ui.el("form.block-product-header__buy"));
    expect(ui.log[3]).toEqual({
      selection: { size: "s", colour: "clay", saucer: "without" },
      quantity: 1,
    });
  });

  it("holds a bound selection until the caller changes it", async () => {
    const ui = await render(
      `<section uioProductHeader ${HEADER} [options]="v.options()" [selection]="v.selection()"
         (selectionChange)="log.push($event)"></section>`,
      { price: { amount: "$24" }, options: OPTIONS, selection: { size: "s", colour: "clay" } },
    );
    const sizes = () => ui.all(".block-product-header__option--button input");
    const swatches = () => ui.all("input.block-product-header__swatch-input");
    await ui.click(swatches()[1]!);
    await ui.click(sizes()[1]!);
    expect(ui.log).toEqual([
      { size: "s", colour: "sage", saucer: "with" },
      { size: "m", colour: "clay", saucer: "with" },
    ]);
    expect(checked(swatches())).toEqual([true, false]);
    expect(checked(sizes())).toEqual([true, false, false]);
    await ui.set("selection", { size: "m", colour: "sage" });
    expect(checked(swatches())).toEqual([false, true]);
    expect(checked(sizes())).toEqual([false, true, false]);
  });

  it("keeps the quantity itself between 1 and maxQuantity, and submits it", async () => {
    const { el, log, type, submit, set } = await render(
      `<section uioProductHeader ${HEADER} [defaultQuantity]="2" [maxQuantity]="5"
         [showQuantity]="v.show()" (quantityChange)="log.push($event)"
         (addToCart)="log.push($event)"></section>`,
      { price: { amount: "$24" }, show: true },
    );
    expect(quantityInput(el).value).toBe("2");
    expect(text(el(".block-product-header__quantity label"))).toBe("Quantity");
    await type(quantityInput(el), "4");
    expect(log).toEqual([4]);
    // Emptied, the quantity is the last number it held.
    await type(quantityInput(el), "");
    expect(log).toEqual([4]);
    await submit(el("form.block-product-header__buy"));
    expect(log[1]).toEqual({ selection: {}, quantity: 4 });
    await set("show", false);
    expect(el(".block-product-header__quantity")).toBeNull();
    await submit(el("form.block-product-header__buy"));
    expect(log[2]).toEqual({ selection: {}, quantity: 4 });
  });

  it("holds a bound quantity", async () => {
    const { el, log, type, submit, set } = await render(
      `<section uioProductHeader ${HEADER} [quantity]="v.quantity()"
         (quantityChange)="log.push($event)" (addToCart)="log.push($event)"></section>`,
      { price: { amount: "$24" }, quantity: 2 },
    );
    await type(quantityInput(el), "3");
    expect(log).toEqual([3]);
    expect(quantityInput(el).value).toBe("2");
    await submit(el("form.block-product-header__buy"));
    expect(log[1]).toEqual({ selection: {}, quantity: 2 });
    await set("quantity", 3);
    expect(quantityInput(el).value).toBe("3");
  });

  it("disables the buy box while unavailable, and swallows a submit while adding", async () => {
    const { el, all, log, submit, set } = await render(
      `<section uioProductHeader ${HEADER} [options]="v.options()" [unavailable]="v.gone()"
         unavailableLabel="Sold out" [adding]="v.adding()" (addToCart)="log.push($event)"></section>`,
      { price: { amount: "$24" }, options: OPTIONS, gone: false, adding: true },
    );
    const add = () => el("button.block-product-header__add") as HTMLButtonElement;
    expect(add().getAttribute("aria-busy")).toBe("true");
    expect(text(add())).toBe("Add to cart");
    await submit(el("form.block-product-header__buy"));
    expect(log).toEqual([]);
    await set("gone", true);
    expect(add().disabled).toBe(true);
    expect(add().hasAttribute("aria-busy")).toBe(false);
    expect(text(add())).toBe("Sold out");
    expect(
      (all("input.block-product-header__swatch-input") as HTMLInputElement[]).every(
        (swatch) => swatch.disabled,
      ),
    ).toBe(true);
    expect(quantityInput(el).disabled).toBe(true);
    await set("adding", false);
    await submit(el("form.block-product-header__buy"));
    expect(log).toEqual([]);
  });

  it("renders each slot only when it's given", async () => {
    const { el, set } = await render(
      `<section uioProductHeader ${HEADER}>
         @if (v.slots()) { <button uioProductHeaderActions id="save">Save</button> }
         @if (v.slots()) { <div uioProductHeaderDetails id="details">Details</div> }
         @if (v.slots()) { <div uioProductHeaderContent id="more">More</div> }
       </section>`,
      { price: { amount: "$24" }, slots: true },
    );
    expect(el(".block-product-header__actions > #save")).not.toBeNull();
    expect(
      el(".block-product-header__info > .block-product-header__details > #details"),
    ).not.toBeNull();
    expect(el(".block-section__inner > .block-product-header__extra > #more")).not.toBeNull();
    await set("slots", false);
    expect(el(".block-product-header__details, .block-product-header__extra, #save")).toBeNull();
    expect(el(".block-product-header__actions > .block-product-header__add")).not.toBeNull();
  });
});

// ── CategoryFilters ─────────────────────────────────────────────────────────

const GROUPS = [
  {
    type: "checkbox",
    id: "material",
    label: "Material",
    options: [
      { value: "clay", label: "Clay", count: 12 },
      { value: "steel", label: "Steel" },
      { value: "glass", label: "Glass", disabled: true },
    ],
  },
  {
    type: "radio",
    id: "size",
    label: "Size",
    options: [
      { value: "s", label: "Small" },
      { value: "l", label: "Large" },
    ],
  },
  {
    type: "range",
    id: "price",
    label: "Price",
    min: 0,
    max: 100,
    step: 5,
    valueLabel: "£{value}",
  },
];
const FILTERS = `title="Filters" triggerLabel="Filters" applyLabel="Show results" [groups]="v.groups()"`;
const PANEL = ".block-category-filters__panel";
const boxes = (all: (s: string) => HTMLElement[], scope = PANEL) =>
  all(`${scope} .block-category-filters__option input[type="checkbox"]`);
const chips = (all: (s: string) => HTMLElement[], scope = PANEL) =>
  all(`${scope} .block-category-filters__chip .tag__label`).map(text);

describe("UioCategoryFilters", () => {
  it("renders React's defaults: responsive, an h2 panel, every group open, nothing chosen", async () => {
    const { el, all } = await render(`<div uioCategoryFilters ${FILTERS}></div>`, {
      groups: GROUPS,
    });
    const host = el("[uioCategoryFilters]");
    expectHasClasses(host, blockCategoryFiltersStyles({ variant: "responsive", content: false }));
    // The `title` input isn't the element's tooltip.
    expect(host.hasAttribute("title")).toBe(false);
    const trigger = el("button.block-category-filters__trigger");
    expect(text(trigger)).toBe("Filters");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const panel = el(PANEL);
    expect(panel.getAttribute("role")).toBe("group");
    const title = labelOf(panel)!;
    expect(title.tagName).toBe("H2");
    expect(text(title)).toBe("Filters");
    expect(title.getAttribute("tabindex")).toBe("-1");
    expect(all(`${PANEL} .accordion__trigger`).map(text)).toEqual(["Material", "Size", "Price"]);
    expect(all(`${PANEL} .accordion__trigger`).map((t) => t.getAttribute("aria-expanded"))).toEqual(
      ["true", "true", "true"],
    );
    expect(all(`${PANEL} .accordion__trigger`)[0]!.closest("h3")).not.toBeNull();
    expect(all(`${PANEL} .block-category-filters__option`).map(text)).toEqual([
      "Clay (12)",
      "Steel",
      "Glass",
    ]);
    expect(checked(boxes(all))).toEqual([false, false, false]);
    expect((boxes(all)[2] as HTMLInputElement).disabled).toBe(true);
    expect(el(`${PANEL} [role="radiogroup"]`).getAttribute("aria-label")).toBe("Size");
    expect(
      all(`${PANEL} .block-category-filters__range [role="slider"]`).map((s) => [
        s.getAttribute("aria-label"),
        s.getAttribute("aria-valuenow"),
      ]),
    ).toEqual([
      ["Minimum", "0"],
      ["Maximum", "100"],
    ]);
    expect(
      el(
        ".block-category-filters__active, .block-category-filters__clear, .block-category-filters__count, " +
          ".block-category-filters__status, .block-category-filters__content, " +
          ".block-category-filters__sheet .block-category-filters__body",
      ),
    ).toBeNull();
  });

  it("takes variant, headingLevel and the labels, and shows what is chosen as chips", async () => {
    const { el, all, set } = await render(
      `<aside uioCategoryFilters ${FILTERS} class="mine" [variant]="v.variant()" [headingLevel]="v.level()"
         [defaultValue]="v.first()" clearLabel="Clear all" [showActive]="v.active()"
         removeLabel="Drop {label}" activeCountLabel="{count} on" rangeMinLabel="From"
         rangeMaxLabel="To"></aside>`,
      {
        groups: GROUPS,
        variant: "responsive",
        level: 4,
        first: { material: ["clay"], size: ["l"], price: [10, 60] },
        active: true,
      },
    );
    const host = el("aside");
    expectHasClasses(host, "mine block-category-filters--responsive");
    expect(labelOf(el(PANEL))!.tagName).toBe("H4");
    expect(all(`${PANEL} .accordion__trigger`)[0]!.closest("h5")).not.toBeNull();
    expect(chips(all)).toEqual(["Clay", "Large", "£10 – £60"]);
    expect(all(`${PANEL} .tag__remove`)[0]!.getAttribute("aria-label")).toBe("Drop Clay");
    expect(text(el(".block-category-filters__count [aria-hidden]"))).toBe("3");
    expect(text(el(".block-category-filters__count .block-category-filters__sr"))).toBe("3 on");
    expect(text(el(`${PANEL} .block-category-filters__clear`))).toBe("Clear all");
    expect(checked(boxes(all))).toEqual([true, false, false]);
    expect(
      all(`${PANEL} .block-category-filters__range [role="slider"]`).map((s) => [
        s.getAttribute("aria-label"),
        s.getAttribute("aria-valuenow"),
      ]),
    ).toEqual([
      ["From", "10"],
      ["To", "60"],
    ]);
    await set("active", false);
    expect(el(".block-category-filters__active")).toBeNull();
    await set("variant", "inline");
    expectHasClasses(host, "block-category-filters--inline");
    expect(el(".block-category-filters__bar, .block-category-filters__trigger")).toBeNull();
    for (const level of [1, 3, 5, 6]) {
      await set("level", level);
      expect(labelOf(el(PANEL))!.tagName).toBe(`H${level}`);
    }
    // A group's heading stops at h6.
    expect(all(`${PANEL} .accordion__trigger`)[0]!.closest("h6")).not.toBeNull();
  });

  it("keeps the choice itself and reports the whole value", async () => {
    const { all, log, click } = await render(
      `<div uioCategoryFilters ${FILTERS} variant="inline" (filtersChange)="log.push($event)"></div>`,
      { groups: GROUPS },
    );
    await click(boxes(all)[0]!);
    expect(log).toEqual([{ material: ["clay"] }]);
    await click(boxes(all)[1]!);
    expect(log[1]).toEqual({ material: ["clay", "steel"] });
    await click(all(`${PANEL} [role="radiogroup"] input`)[1]!);
    expect(log[2]).toEqual({ material: ["clay", "steel"], size: ["l"] });
    expect(checked(boxes(all))).toEqual([true, true, false]);
    expect(chips(all)).toEqual(["Clay", "Steel", "Large"]);
    await click(boxes(all)[0]!);
    expect(log[3]).toEqual({ material: ["steel"], size: ["l"] });
    expect(chips(all)).toEqual(["Steel", "Large"]);
  });

  it("holds a bound value until the caller changes it", async () => {
    const { all, log, click, set } = await render(
      `<div uioCategoryFilters ${FILTERS} variant="inline" [value]="v.value()"
         (filtersChange)="log.push($event)"></div>`,
      { groups: GROUPS, value: { material: ["steel"] } },
    );
    await click(boxes(all)[0]!);
    await click(all(`${PANEL} [role="radiogroup"] input`)[0]!);
    // A group's values are kept in its options' order.
    expect(log).toEqual([{ material: ["clay", "steel"] }, { material: ["steel"], size: ["s"] }]);
    expect(checked(boxes(all))).toEqual([false, true, false]);
    expect(checked(all(`${PANEL} [role="radiogroup"] input`))).toEqual([false, false]);
    expect(chips(all)).toEqual(["Steel"]);
    await set("value", { material: ["clay"] });
    expect(checked(boxes(all))).toEqual([true, false, false]);
  });

  it("removes a chip and moves focus to the next, then to the title once all are clear", async () => {
    const { el, all, log, click } = await render(
      `<div uioCategoryFilters ${FILTERS} variant="inline" clearLabel="Clear all"
         [defaultValue]="v.first()" (filtersChange)="log.push($event)"></div>`,
      { groups: GROUPS, first: { material: ["clay", "steel"], size: ["s"] } },
    );
    const removes = () => all(`${PANEL} .tag__remove`);
    await click(removes()[0]!);
    expect(log).toEqual([{ material: ["steel"], size: ["s"] }]);
    expect(chips(all)).toEqual(["Steel", "Small"]);
    expect(document.activeElement).toBe(removes()[0]);
    // The last chip: focus goes to the one before it.
    await click(removes()[1]!);
    expect(chips(all)).toEqual(["Steel"]);
    expect(document.activeElement).toBe(removes()[0]);
    await click(removes()[0]!);
    expect(log[2]).toEqual({});
    expect(el(".block-category-filters__active, .block-category-filters__clear")).toBeNull();
    expect(document.activeElement).toBe(labelOf(el(PANEL)));
  });

  it("clears everything from the clear button, and focuses the title", async () => {
    const { el, log, click } = await render(
      `<div uioCategoryFilters ${FILTERS} variant="inline" clearLabel="Clear all"
         [defaultValue]="v.first()" (filtersChange)="log.push($event)"></div>`,
      { groups: GROUPS, first: { material: ["clay"], price: [20, 80] } },
    );
    await click(el(`${PANEL} .block-category-filters__clear`));
    expect(log).toEqual([{}]);
    expect(el(".block-category-filters__chip")).toBeNull();
    expect(document.activeElement).toBe(labelOf(el(PANEL)));
  });

  it("says the result only once it changes", async () => {
    const { el, set } = await render(
      `<div uioCategoryFilters ${FILTERS} [resultsLabel]="v.results()"></div>`,
      { groups: GROUPS, results: "24 products" },
    );
    const status = () => el(".block-category-filters__status");
    expect(status().getAttribute("role")).toBe("status");
    expect(text(status())).toBe("");
    await set("results", "8 products");
    expect(text(status())).toBe("8 products");
    await set("results", undefined);
    expect(el(".block-category-filters__status")).toBeNull();
  });

  it("renders the Sheet's content only while it is open, with the same filters", async () => {
    const { el, all, log, click } = await render(
      `<div uioCategoryFilters ${FILTERS} clearLabel="Clear all" resultsLabel="24 products"
         [defaultValue]="v.first()" (filtersChange)="log.push($event)"></div>`,
      { groups: GROUPS, first: { material: ["clay"] } },
    );
    const SHEET = ".block-category-filters__sheet";
    expect(el(`${SHEET} .block-category-filters__body`)).toBeNull();
    await click(el(".block-category-filters__trigger"));
    expect(el(".block-category-filters__trigger").getAttribute("aria-expanded")).toBe("true");
    const sheet = el(SHEET);
    expect(sheet.getAttribute("role")).toBe("dialog");
    expect(text(labelOf(sheet))).toBe("Filters");
    expect(chips(all, SHEET)).toEqual(["Clay"]);
    expect(checked(boxes(all, SHEET))).toEqual([true, false, false]);
    // The Sheet's result is there to read; the panel's is the one that announces.
    expect(text(el(`${SHEET} .block-category-filters__results`))).toBe("24 products");
    expect(text(el(`${SHEET} .block-category-filters__clear`))).toBe("Clear all");
    await click(boxes(all, SHEET)[1]!);
    expect(log).toEqual([{ material: ["clay", "steel"] }]);
    expect(chips(all, SHEET)).toEqual(["Clay", "Steel"]);
    expect(chips(all)).toEqual(["Clay", "Steel"]);
    const apply = el(`${SHEET} .block-category-filters__apply`);
    expect(text(apply)).toBe("Show results");
    await click(apply);
    expect(el(".block-category-filters__trigger").getAttribute("aria-expanded")).toBe("false");
    expect(el(`${SHEET} .block-category-filters__body`)).toBeNull();
  });

  it("puts the content slot beside the panel, and takes it away", async () => {
    const { el, set } = await render(
      `<div uioCategoryFilters ${FILTERS}>
         @if (v.slot()) { <div uioCategoryFiltersContent id="grid">Products</div> }
       </div>`,
      { groups: GROUPS, slot: true },
    );
    expect(
      el(".block-category-filters__layout > .block-category-filters__content > #grid"),
    ).not.toBeNull();
    expectHasClasses(el("[uioCategoryFilters]"), blockCategoryFiltersStyles({ content: true }));
    await set("slot", false);
    expect(el(".block-category-filters__content")).toBeNull();
    expect(
      el("[uioCategoryFilters]").classList.contains("block-category-filters--with-content"),
    ).toBe(false);
  });

  it("renders the same before the page loads: closed, the status empty", async () => {
    const { el, all } = await render(
      `<div uioCategoryFilters ${FILTERS} resultsLabel="24 products" [defaultValue]="v.first()"></div>`,
      { groups: GROUPS, first: { material: ["clay"] } },
      { before: "mount" },
    );
    expect(text(el(".block-category-filters__status"))).toBe("");
    expect(chips(all)).toEqual(["Clay"]);
    expect(el(".block-category-filters__sheet .block-category-filters__body")).toBeNull();
    expect(el(".block-category-filters__trigger").getAttribute("aria-expanded")).toBe("false");
  });
});

// ── Cart ────────────────────────────────────────────────────────────────────

const LINES = [
  {
    id: "planter",
    title: "Clay planter",
    href: "/products/planter",
    description: "Large",
    image: PICTURE,
    price: { amount: "$24", compareAt: "$32" },
    quantity: 2,
    maxQuantity: 4,
    note: "Ships Friday",
  },
  { id: "trowel", title: "Trowel", price: { amount: "$12" }, quantity: 1, total: "$12.00" },
  { id: "can", title: "Watering can", price: { amount: "$30" }, quantity: 1 },
];
const SUMMARY = {
  rows: [
    { label: "Subtotal", value: "$90" },
    { label: "Shipping", value: "Free", detail: "Standard" },
  ],
  total: { label: "Total", value: "$90" },
};
const CART = `title="Your cart" checkoutLabel="Checkout" [lines]="v.lines()"`;
const lineInputs = (all: (s: string) => HTMLElement[]) =>
  all(".block-cart__quantity input") as HTMLInputElement[];

describe("UioCart", () => {
  it("renders React's defaults: a drawer, closed, with nothing on the page", async () => {
    const { el, root } = await render(
      `<button uioButton [uioCartTrigger]="cart" class="open">Cart</button>
       <div uioCart #cart="uioCart" ${CART}><p uioCartEmpty>Empty.</p></div>`,
      { lines: LINES },
    );
    // The element the caller wrote leaves the page, as uio-sheet does.
    expect(root.querySelector("[uioCart]")).toBeNull();
    // The Sheet's popup is there, closed and empty.
    expect(el('[role="dialog"]').hidden).toBe(true);
    expect(el(".block-cart__header, .block-cart__lines, .block-cart__status")).toBeNull();
    const trigger = el(".open");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens from its trigger, and renders the lines only while open", async () => {
    const { el, all, click } = await render(
      `<button uioButton [uioCartTrigger]="cart" class="open">Cart</button>
       <div uioCart #cart="uioCart" ${CART} description="Three items" [summary]="v.summary()"
         panelClass="mine"></div>`,
      { lines: LINES, summary: SUMMARY },
    );
    await click(el(".open"));
    expect(el(".open").getAttribute("aria-expanded")).toBe("true");
    const popup = el('[role="dialog"]');
    expectHasClasses(popup, `${blockCartStyles({ variant: "drawer" })} mine`);
    expect(text(labelOf(popup))).toBe("Your cart");
    expect(labelOf(popup)!.tagName).toBe("H2");
    expect(text(document.getElementById(popup.getAttribute("aria-describedby")!))).toBe(
      "Three items",
    );
    expect(all(".block-cart__line").map((l) => l.getAttribute("data-cart-line"))).toEqual([
      "planter",
      "trowel",
      "can",
    ]);
    // In a drawer a line's title is an h3, whatever the heading level.
    expect(all(".block-cart__title").map((t) => t.tagName)).toEqual(["H3", "H3", "H3"]);
    expect(el(".block-cart__status").getAttribute("role")).toBe("status");
    await click(el(".dialog__close, [data-part='close-trigger']"));
    expect(el(".block-cart__lines")).toBeNull();
    expect(el(".open").getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps open itself from defaultOpen, and follows a bound open", async () => {
    const first = await render(
      `<div uioCart ${CART} [defaultOpen]="true" continueLabel="Keep shopping"
         (continue)="log.push('continue')" (openChange)="log.push($event)"></div>`,
      { lines: LINES },
    );
    expect(first.el(".block-cart__lines")).not.toBeNull();
    // The continue button of a drawer closes it.
    await first.click(first.el("button.block-cart__continue"));
    expect(first.log).toEqual([false, "continue"]);
    expect(first.el(".block-cart__lines")).toBeNull();
    TestBed.resetTestingModule();
    document.body.innerHTML = "";
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });

    const bound = await render(`<div uioCart ${CART} [(open)]="v.open"></div>`, {
      lines: LINES,
      open: false,
    });
    expect(bound.el(".block-cart__lines")).toBeNull();
    await bound.set("open", true);
    expect(bound.el(".block-cart__lines")).not.toBeNull();
    await bound.click(bound.el(".dialog__close, [data-part='close-trigger']"));
    expect(bound.v["open"]!()).toBe(false);
    expect(bound.el(".block-cart__lines")).toBeNull();
  });

  it("is a section of the page as `page`, named by its title", async () => {
    const { el, all, set } = await render(
      `<section uioCart ${CART} variant="page" eyebrow="Shop" description="Three items"
         [headingLevel]="v.level()" tone="subtle" [summary]="v.summary()"
         [attr.aria-label]="v.name()"></section>`,
      { lines: LINES, summary: SUMMARY, level: 1, name: undefined },
    );
    const host = el("section");
    expectHasClasses(
      host,
      `block-section block-section--subtle ${blockCartStyles({ variant: "page" })}`,
    );
    expect(text(labelOf(host))).toBe("Your cart");
    expect(labelOf(host)?.closest("h1")).not.toBeNull();
    expect(text(el(".section-header"))).toContain("Shop");
    expect(text(el(".section-header"))).toContain("Three items");
    expect(all(".block-cart__title").map((t) => t.tagName)).toEqual(["H2", "H2", "H2"]);
    // The Sheet a trigger would look for stays closed and empty.
    expect(el('[role="dialog"]').hidden).toBe(true);
    expect(el('[role="dialog"] .block-cart__lines')).toBeNull();
    await set("level", 6);
    expect(all(".block-cart__title")[0]!.tagName).toBe("H6");
    await set("name", "Basket");
    expect(host.getAttribute("aria-label")).toBe("Basket");
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("draws each line: its link, picture, price or total, and the sums", async () => {
    const { el, all } = await render(
      `<section uioCart ${CART} variant="page" [summary]="v.summary()"
         quantityLabel="How many: {title}" removeLabel="Take out {title}"
         compareAtLabel="was {price}" priceLabel="now {price}"></section>`,
      { lines: LINES, summary: SUMMARY },
    );
    const lines = all(".block-cart__line");
    const link = lines[0]!.querySelector(".block-cart__title a")!;
    expect(link.getAttribute("href")).toBe("/products/planter");
    expectHasClasses(link, "block-cart__link");
    expect(lines[1]!.querySelector(".block-cart__title a")).toBeNull();
    expect(lines[0]!.querySelector("img.block-cart__image")!.getAttribute("alt")).toBe(
      "A clay planter",
    );
    expect(lines[1]!.querySelector(".block-cart__media")).toBeNull();
    expect(text(lines[0]!.querySelector(".block-cart__description"))).toBe("Large");
    expect(text(lines[0]!.querySelector(".block-cart__note"))).toBe("Ships Friday");
    // Without a total the money is the price, and there is no unit price.
    expect(lines[0]!.querySelector(".block-cart__unit")).toBeNull();
    expect(text(lines[0]!.querySelector(".block-cart__money .block-product__amount"))).toBe(
      "now $24",
    );
    expect(text(lines[0]!.querySelector(".block-cart__money .block-product__compare"))).toBe(
      "was $32",
    );
    // With one, the money is the total and the price is the unit's.
    expect(text(lines[1]!.querySelector(".block-cart__unit .block-product__amount"))).toBe("$12");
    expect(text(lines[1]!.querySelector(".block-cart__money"))).toBe("$12.00");
    expect(lineInputs(all).map((i) => i.value)).toEqual(["2", "1", "1"]);
    expect(text(lines[0]!.querySelector(".block-cart__quantity label"))).toBe(
      "How many: Clay planter",
    );
    expect(all(".block-cart__remove").map((b) => b.getAttribute("aria-label"))).toEqual([
      "Take out Clay planter",
      "Take out Trowel",
      "Take out Watering can",
    ]);
    const rows = all("dl.block-order-summary > .block-order-summary__row");
    expect(rows.map((row) => text(row.querySelector("dt")))).toEqual([
      "Subtotal",
      "Shipping Standard",
      "Total",
    ]);
    expect(rows.map((row) => text(row.querySelector("dd")))).toEqual(["$90", "Free", "$90"]);
    expectHasClasses(rows[2]!, "block-order-summary__row--total");
  });

  it("reports a quantity a line may take, by the line's id, and holds no cart", async () => {
    const { all, log, type } = await render(
      `<section uioCart ${CART} variant="page" (lineQuantityChange)="log.push($event)"></section>`,
      { lines: LINES },
    );
    await type(lineInputs(all)[0]!, "3");
    expect(log).toEqual([{ id: "planter", quantity: 3 }]);
    // Emptied, or the quantity it has: nothing to report.
    await type(lineInputs(all)[1]!, "");
    await type(lineInputs(all)[1]!, "1");
    expect(log).toHaveLength(1);
    // An emptied field goes back to the line's quantity once it is left.
    await type(lineInputs(all)[2]!, "");
    lineInputs(all)[2]!.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await type(lineInputs(all)[1]!, "2");
    expect(lineInputs(all)[2]!.value).toBe("1");
    expect(log[1]).toEqual({ id: "trowel", quantity: 2 });
  });

  it("reports a removal, and moves focus once the line is gone", async () => {
    const { el, all, log, click, set } = await render(
      `<section uioCart ${CART} variant="page" (lineRemove)="log.push($event)">
         <div uioCartEmpty><a href="/shop" id="shop">Shop</a></div>
       </section>`,
      { lines: LINES },
    );
    const removes = () => all(".block-cart__remove");
    await click(removes()[0]!);
    expect(log).toEqual(["planter"]);
    // Nothing moves until the caller takes the line out.
    expect(all(".block-cart__line")).toHaveLength(3);
    await set("lines", LINES.slice(1));
    expect(document.activeElement).toBe(removes()[0]);
    expect(removes()[0]!.closest("[data-cart-line]")!.getAttribute("data-cart-line")).toBe(
      "trowel",
    );
    // The last line: focus goes to the one before it.
    await click(removes()[1]!);
    await set("lines", [LINES[1]]);
    expect(document.activeElement).toBe(removes()[0]);
    // The only line: focus goes into the empty state.
    await click(removes()[0]!);
    await set("lines", []);
    expect(el(".block-cart__lines, .block-cart__aside")).toBeNull();
    expect(el(".block-cart__empty").getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement).toBe(el("#shop"));
  });

  it("focuses the empty region itself when nothing in it takes focus", async () => {
    const { el, click, set } = await render(
      `<section uioCart ${CART} variant="page"><p uioCartEmpty>Your cart is empty.</p></section>`,
      { lines: [LINES[1]] },
    );
    await click(el(".block-cart__remove"));
    await set("lines", []);
    expect(document.activeElement).toBe(el(".block-cart__empty"));
    expect(text(el(".block-cart__empty"))).toBe("Your cart is empty.");
  });

  it("goes to pay from a button or a link, busy while checking out", async () => {
    const { el, log, click, set } = await render(
      `<section uioCart ${CART} variant="page" [checkoutHref]="v.href()" [checkingOut]="v.busy()"
         [continueLabel]="v.keep()" [continueHref]="v.keepHref()" (checkout)="log.push('checkout')"
         (continue)="log.push('continue')"></section>`,
      { lines: LINES, href: undefined, busy: false, keep: undefined, keepHref: undefined },
    );
    const pay = () => el(".block-cart__actions .block-cart__checkout");
    expect(pay().tagName).toBe("BUTTON");
    expect(text(pay())).toBe("Checkout");
    expect(el(".block-cart__continue")).toBeNull();
    await click(pay());
    expect(log).toEqual(["checkout"]);
    await set("busy", true);
    expect(pay().getAttribute("aria-busy")).toBe("true");
    await click(pay());
    expect(log).toEqual(["checkout"]);
    // A link: while busy it has nowhere to go.
    await set("href", "/checkout");
    expect(pay().tagName).toBe("A");
    expect(pay().getAttribute("aria-busy")).toBe("true");
    expect(pay().hasAttribute("href")).toBe(false);
    await set("busy", false);
    expect(pay().getAttribute("href")).toBe("/checkout");
    expect(pay().hasAttribute("aria-busy")).toBe(false);
    pay().addEventListener("click", (event) => event.preventDefault());
    await click(pay());
    expect(log).toEqual(["checkout", "checkout"]);
    // The continue action: a button, or a link with an href. An href alone is nothing.
    await set("keepHref", "/shop");
    expect(el(".block-cart__continue")).toBeNull();
    await set("keep", "Keep shopping");
    const keep = () => el(".block-cart__actions .block-cart__continue");
    expect(keep().tagName).toBe("A");
    expect(keep().getAttribute("href")).toBe("/shop");
    expectHasClasses(keep(), "btn--secondary");
    await set("keepHref", undefined);
    expect(keep().tagName).toBe("BUTTON");
    await click(keep());
    expect(log[2]).toBe("continue");
  });

  it("takes its links through ng-template[uioBlockLink]", async () => {
    const { el } = await render(
      `<section uioCart ${CART} variant="page" checkoutHref="/checkout" continueLabel="Keep shopping"
         continueHref="/shop">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      { lines: LINES },
    );
    expect(el(".block-cart__title a.router").getAttribute("href")).toBe("/app/products/planter");
    expect(el("a.router.block-cart__checkout").getAttribute("href")).toBe("/app/checkout");
    expect(el("a.router.block-cart__continue").getAttribute("href")).toBe("/app/shop");
  });

  it("says statusLabel in a live region that is empty until given one", async () => {
    const { el, set } = await render(
      `<section uioCart ${CART} variant="page" [statusLabel]="v.status()"></section>`,
      { lines: LINES, status: undefined },
    );
    const status = () => el("p.block-cart__status");
    expect(status().getAttribute("role")).toBe("status");
    expect(text(status())).toBe("");
    await set("status", "Trowel removed");
    expect(text(status())).toBe("Trowel removed");
    // The region is there with no lines too.
    await set("lines", []);
    expect(text(status())).toBe("Trowel removed");
  });

  it("renders each slot only when it's given", async () => {
    const { el, set } = await render(
      `<section uioCart ${CART} variant="page" [summary]="v.summary()">
         @if (v.slots()) { <a uioCartActions id="save">Save</a> }
         @if (v.slots()) { <div uioCartNote id="note">Free returns</div> }
         @if (v.slots()) { <div uioCartFooter id="cards">We take cards</div> }
       </section>`,
      { lines: LINES, summary: SUMMARY, slots: true },
    );
    expect(el(".section-header__actions > #save")).not.toBeNull();
    expect(el(".block-cart__aside > .block-cart__note-slot > #note")).not.toBeNull();
    expect(el(".block-cart__aside > .block-cart__footer > #cards")).not.toBeNull();
    await set("slots", false);
    expect(el(".block-cart__note-slot, .block-cart__footer, .section-header__actions")).toBeNull();
    await set("summary", undefined);
    expect(el(".block-order-summary")).toBeNull();
  });
});

// ── Checkout ────────────────────────────────────────────────────────────────

const SECTIONS = [
  {
    id: "contact",
    title: "Contact",
    description: "For the receipt.",
    fields: [
      { name: "email", label: "Email", type: "email", required: true },
      { name: "name", label: "Name", width: "half" },
      {
        name: "country",
        label: "Country",
        type: "select",
        width: "half",
        options: [
          { value: "ca", label: "Canada" },
          { value: "us", label: "United States" },
        ],
      },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    name: "delivery",
    required: true,
    choices: [
      { value: "standard", label: "Standard", price: "Free", description: "5 days" },
      { value: "express", label: "Express", price: "$12" },
    ],
  },
  { id: "payment", title: "Payment", content: "card" },
];
const CHECKOUT = `summaryTitle="Order summary" submitLabel="Pay $90" [summary]="v.summary()" [sections]="v.sections()"`;
const field = (name: string) => `[data-checkout-field="${name}"] .field__control`;
const fieldError = (el: (s: string) => HTMLElement, name: string) =>
  text(el(`[data-checkout-field="${name}"] .field-error`));
const cards = (all: (s: string) => HTMLElement[]) =>
  all('[data-checkout-field="delivery"] input[type="radio"]');

describe("UioCheckout", () => {
  it("renders React's defaults: split, the summary an h1, a fieldset a section", async () => {
    const { el, all } = await render(`<section uioCheckout ${CHECKOUT}></section>`, {
      summary: SUMMARY,
      sections: SECTIONS,
    });
    const host = el("section");
    expectHasClasses(host, `${SECTION} ${blockCheckoutStyles({ layout: "split" })}`);
    // No title: nothing names the section, and the summary's title takes the level.
    expect(host.hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".section-header")).toBeNull();
    const summary = el(".block-checkout__summary");
    expect(summary.getAttribute("role")).toBe("group");
    expect(labelOf(summary)!.tagName).toBe("H1");
    expect(text(labelOf(summary))).toBe("Order summary");
    expect(el(".block-checkout__lines")).toBeNull();
    expect(text(el(".block-order-summary__row--total"))).toContain("$90");
    const form = el("form.block-checkout__form");
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(
      all("fieldset.block-checkout__section").map((s) => s.dataset["checkoutSection"]),
    ).toEqual(["contact", "delivery", "payment"]);
    expect(all("legend.block-checkout__legend").map(text)).toEqual([
      "Contact",
      "Delivery",
      "Payment",
    ]);
    expect(text(el(".block-checkout__section-description"))).toBe("For the receipt.");
    expect(all(".block-checkout__field").map((f) => f.dataset["checkoutField"])).toEqual([
      "email",
      "name",
      "country",
      "notes",
    ]);
    expectHasClasses(all(".block-checkout__field")[0]!, "block-checkout__field--full");
    expectHasClasses(all(".block-checkout__field")[1]!, "block-checkout__field--half");
    expect(el(field("email")).getAttribute("type")).toBe("email");
    expect(el(field("notes")).tagName).toBe("TEXTAREA");
    expect(el('[data-checkout-field="country"] .select-field__trigger')).not.toBeNull();
    // A choice with a price says both in its title.
    expect(all('[data-checkout-field="delivery"] .selection-card__title').map(text)).toEqual([
      "Standard, Free",
      "Express, $12",
    ]);
    expect(text(el('[data-checkout-field="delivery"] .selection-card__description'))).toBe(
      "5 days",
    );
    expect(checked(cards(all))).toEqual([false, false]);
    // A content section with no template: its box, empty. Never a card field.
    expect(el('[data-checkout-section="payment"] .block-checkout__content').children.length).toBe(
      0,
    );
    const pay = el(".block-checkout__submit button");
    expect(pay.getAttribute("type")).toBe("submit");
    expect(text(pay)).toBe("Pay $90");
    expect(
      el(".block-checkout__terms, .block-checkout__alert, .block-checkout__summary-note"),
    ).toBeNull();
  });

  it("takes layout, tone, the heading and the labels, and lists the order's lines", async () => {
    const { el, all, set } = await render(
      `<section uioCheckout ${CHECKOUT} [layout]="v.layout()" tone="subtle" [title]="v.title()"
         eyebrow="Step 2" description="Almost there." [headingLevel]="v.level()" [lines]="v.lines()"
         lineQuantityLabel="× {count}" choiceLabel="{label} ({price})" compareAtLabel="was {price}"
         priceLabel="now {price}" [attr.aria-label]="v.name()"></section>`,
      {
        summary: SUMMARY,
        sections: SECTIONS,
        layout: "stacked",
        title: "Checkout",
        level: 2,
        lines: LINES,
        name: undefined,
      },
    );
    const host = el("section");
    expectHasClasses(host, `block-section--subtle ${blockCheckoutStyles({ layout: "stacked" })}`);
    expect(text(labelOf(host))).toBe("Checkout");
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    expect(text(el(".section-header"))).toContain("Step 2");
    expect(text(el(".section-header"))).toContain("Almost there.");
    // Under a title the summary's is one level down.
    expect(labelOf(el(".block-checkout__summary"))!.tagName).toBe("H3");
    const lines = all(".block-checkout__line");
    expect(lines).toHaveLength(3);
    expect(lines[0]!.querySelector(".block-checkout__line-title a")!.getAttribute("href")).toBe(
      "/products/planter",
    );
    expect(lines[1]!.querySelector(".block-checkout__line-title a")).toBeNull();
    expect(lines[0]!.querySelector("img.block-checkout__image")).not.toBeNull();
    expect(text(lines[0]!.querySelector(".block-checkout__line-description"))).toBe("Large");
    expect(text(lines[0]!.querySelector(".block-checkout__line-quantity"))).toBe("× 2");
    expect(text(lines[0]!.querySelector(".block-checkout__line-note"))).toBe("Ships Friday");
    expect(text(lines[0]!.querySelector(".block-checkout__money .block-product__amount"))).toBe(
      "now $24",
    );
    expect(text(lines[0]!.querySelector(".block-checkout__money .block-product__compare"))).toBe(
      "was $32",
    );
    expect(text(lines[1]!.querySelector(".block-checkout__money"))).toBe("$12.00");
    // A line is read, not changed.
    expect(el(".block-checkout__summary input, .block-checkout__summary button")).toBeNull();
    expect(all('[data-checkout-field="delivery"] .selection-card__title').map(text)).toEqual([
      "Standard (Free)",
      "Express ($12)",
    ]);
    await set("layout", "split");
    expectHasClasses(host, blockCheckoutStyles({ layout: "split" }));
    await set("level", 6);
    expect(labelOf(el(".block-checkout__summary"))!.tagName).toBe("H6");
    await set("title", undefined);
    await set("level", 4);
    expect(labelOf(el(".block-checkout__summary"))!.tagName).toBe("H4");
    await set("name", "Pay");
    expect(host.getAttribute("aria-label")).toBe("Pay");
    await set("lines", []);
    expect(el(".block-checkout__lines")).toBeNull();
  });

  it("keeps what is typed and picked itself, and submits it once it's all there", async () => {
    const ui = await render(
      `<section uioCheckout ${CHECKOUT} [defaultValues]="v.first()"
         (valuesChange)="log.push($event)" (checkoutSubmit)="log.push({ sent: $event })"></section>`,
      { summary: SUMMARY, sections: SECTIONS, first: { name: "Ada", delivery: "express" } },
    );
    const { el, all, log, type, click, submit } = ui;
    expect((el(field("name")) as HTMLInputElement).value).toBe("Ada");
    expect(checked(cards(all))).toEqual([false, true]);
    await type(el(field("email")), "ada@example.com");
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ email: "ada@example.com", name: "Ada", delivery: "express" });
    await click(cards(all)[0]!);
    expect(log[1]).toMatchObject({ delivery: "standard" });
    await pick(ui, el('[data-checkout-field="country"] .select-field__trigger'), "Canada");
    expect(log[2]).toMatchObject({ country: "ca" });
    await type(el(field("notes")), "Leave it by the door");
    await submit(el("form.block-checkout__form"));
    expect(log[4]).toEqual({
      sent: {
        email: "ada@example.com",
        name: "Ada",
        country: "ca",
        notes: "Leave it by the door",
        delivery: "standard",
      },
    });
  });

  it("holds bound values until the caller changes them", async () => {
    const { el, all, log, type, click, set } = await render(
      `<section uioCheckout ${CHECKOUT} [values]="v.values()" (valuesChange)="log.push($event)"></section>`,
      { summary: SUMMARY, sections: SECTIONS, values: { name: "Ada", delivery: "express" } },
    );
    await type(el(field("name")), "Grace");
    await click(cards(all)[0]!);
    expect(log).toHaveLength(2);
    expect(log[0]).toMatchObject({ name: "Grace" });
    expect(log[1]).toMatchObject({ name: "Ada", delivery: "standard" });
    expect((el(field("name")) as HTMLInputElement).value).toBe("Ada");
    expect(checked(cards(all))).toEqual([false, true]);
    await set("values", { name: "Grace", delivery: "standard" });
    expect((el(field("name")) as HTMLInputElement).value).toBe("Grace");
    expect(checked(cards(all))).toEqual([true, false]);
  });

  it("stops a submit with something missing, names each error, and focuses the first", async () => {
    const { el, all, log, type, click, submit } = await render(
      `<section uioCheckout ${CHECKOUT} [messages]="v.messages()"
         (checkoutSubmit)="log.push($event)"></section>`,
      {
        summary: SUMMARY,
        sections: SECTIONS,
        messages: { required: "Needed", email: "Not an email", choice: "Pick one" },
      },
    );
    await submit(el("form.block-checkout__form"));
    expect(log).toEqual([]);
    expect(fieldError(el, "email")).toBe("Needed");
    expect(el(field("email")).getAttribute("aria-invalid")).toBe("true");
    expect(text(el('[data-checkout-field="delivery"] .selection-card-group__error'))).toBe(
      "Pick one",
    );
    expect(document.activeElement).toBe(el(field("email")));
    // An error leaves when its field changes; the others stay.
    await type(el(field("email")), "ada");
    expect(el('[data-checkout-field="email"] .field-error')).toBeNull();
    expect(el('[data-checkout-field="delivery"] .selection-card-group__error')).not.toBeNull();
    await submit(el("form.block-checkout__form"));
    expect(fieldError(el, "email")).toBe("Not an email");
    await type(el(field("email")), "ada@example.com");
    // With the fields right, focus goes to the first radio of the missing choice.
    await submit(el("form.block-checkout__form"));
    expect(log).toEqual([]);
    expect(document.activeElement).toBe(cards(all)[0]);
    await click(cards(all)[1]!);
    expect(el('[data-checkout-field="delivery"] .selection-card-group__error')).toBeNull();
    await submit(el("form.block-checkout__form"));
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ email: "ada@example.com", delivery: "express" });
  });

  it("shows the caller's errors beside its own, until that field changes", async () => {
    const { el, type, set } = await render(
      `<section uioCheckout ${CHECKOUT} [errors]="v.errors()"></section>`,
      { summary: SUMMARY, sections: SECTIONS, errors: { name: "Too short" } },
    );
    expect(fieldError(el, "name")).toBe("Too short");
    await type(el(field("name")), "Ada Lovelace");
    expect(el('[data-checkout-field="name"] .field-error')).toBeNull();
    await set("errors", { name: "Still too short", email: "Taken" });
    expect(fieldError(el, "name")).toBe("Still too short");
    expect(fieldError(el, "email")).toBe("Taken");
    await set("errors", undefined);
    expect(el(".field-error")).toBeNull();
  });

  it("is busy while submitting and swallows a submit; shows the error slot on error", async () => {
    const { el, log, submit, set } = await render(
      `<section uioCheckout ${CHECKOUT} [status]="v.status()" (checkoutSubmit)="log.push($event)">
         @if (v.slot()) { <span uioCheckoutErrorMessage id="failed">The card was declined.</span> }
       </section>`,
      { summary: SUMMARY, sections: [SECTIONS[2]], status: "idle", slot: true },
    );
    const pay = () => el(".block-checkout__submit button");
    expect(pay().hasAttribute("aria-busy")).toBe(false);
    expect(el(".block-checkout__alert")).toBeNull();
    await set("status", "submitting");
    expect(pay().getAttribute("aria-busy")).toBe("true");
    await submit(el("form.block-checkout__form"));
    expect(log).toEqual([]);
    await set("status", "error");
    expect(pay().hasAttribute("aria-busy")).toBe(false);
    const alert = el(".block-checkout__alert .alert");
    expectHasClasses(alert, "alert--error");
    expect(alert.querySelector("#failed")).not.toBeNull();
    await submit(el("form.block-checkout__form"));
    expect(log).toEqual([{}]);
    // Without the slot an error shows no alert.
    await set("slot", false);
    expect(el(".block-checkout__alert")).toBeNull();
  });

  it("renders the section-content template for the sections that have content", async () => {
    const { el, all } = await render(
      `<section uioCheckout ${CHECKOUT}>
         <ng-template uioCheckoutSectionContent let-section let-index="index">
           <div class="pay">{{ index }}: {{ section.content }}</div>
         </ng-template>
       </section>`,
      {
        summary: SUMMARY,
        sections: [...SECTIONS, { id: "gift", title: "Gift" }],
      },
    );
    expect(all(".pay").map(text)).toEqual(["2: card"]);
    expect(
      el('[data-checkout-section="payment"] > .block-checkout__content > .pay'),
    ).not.toBeNull();
    expect(el('[data-checkout-section="gift"] > .block-checkout__content').children.length).toBe(0);
    // The block draws no card field of its own.
    expect(el('[data-checkout-section="payment"] input')).toBeNull();
  });

  it("renders each slot only when it's given", async () => {
    const { el, set } = await render(
      `<section uioCheckout ${CHECKOUT} title="Checkout">
         @if (v.slots()) { <a uioCheckoutActions id="back">Back to cart</a> }
         @if (v.slots()) { <p uioCheckoutSummaryNote id="note">Free returns</p> }
         @if (v.slots()) { <p uioCheckoutTerms id="terms">By paying you agree.</p> }
       </section>`,
      { summary: SUMMARY, sections: SECTIONS, slots: true },
    );
    expect(el(".section-header__actions > #back")).not.toBeNull();
    expect(el(".block-checkout__summary > .block-checkout__summary-note > #note")).not.toBeNull();
    expect(el("form > .block-checkout__terms > #terms")).not.toBeNull();
    await set("slots", false);
    expect(
      el(".block-checkout__summary-note, .block-checkout__terms, .section-header__actions"),
    ).toBeNull();
  });

  it("takes a line's link through ng-template[uioBlockLink]", async () => {
    const { el } = await render(
      `<section uioCheckout ${CHECKOUT} [lines]="v.lines()">
         <ng-template uioBlockLink let-link>
           <a uioBlockLinkButton class="router" [attr.href]="'/app' + link.href"></a>
         </ng-template>
       </section>`,
      { summary: SUMMARY, sections: SECTIONS, lines: LINES },
    );
    const link = el(".block-checkout__line-title a.router");
    expect(link.getAttribute("href")).toBe("/app/products/planter");
    expectHasClasses(link, "block-checkout__link");
  });

  it("renders the same before the page loads", async () => {
    const { el, all } = await render(
      `<section uioCheckout ${CHECKOUT} title="Checkout" [defaultValues]="v.first()"
         [errors]="v.errors()"></section>`,
      {
        summary: SUMMARY,
        sections: SECTIONS,
        first: { name: "Ada", delivery: "express" },
        errors: { email: "Taken" },
      },
      { before: "mount" },
    );
    expect(text(labelOf(el("section")))).toBe("Checkout");
    expect((el(field("name")) as HTMLInputElement).value).toBe("Ada");
    expect(checked(cards(all))).toEqual([false, true]);
    expect(fieldError(el, "email")).toBe("Taken");
  });
});
