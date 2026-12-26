// Equal data in new objects keeps every element (#269).
//
// A refetch, or a parent rebuilding its arrays, hands a block equal items in
// new objects. React and Svelte keep each element whose key survives. A Vue
// block that made the parts it hands a library component (an Accordion's
// panels, Tabs' panels, a Carousel's slides, a Marquee's items) inside a
// `computed` made new components each time, and Vue mounted everything in them
// again: a focused checkbox or link lost focus to the page. The parity harness
// checks this in all four libraries (`copyProps`); these pin it down in jsdom.
import { createApp, h, nextTick, shallowRef, type App, type Component } from "vue";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  ActivityFeed,
  CategoryFilters,
  FeatureTabs,
  Gallery,
  HeaderNav,
  LogoCloud,
  Pricing,
  ProductHeader,
  Testimonials,
} from "./index.js";

beforeAll(() => {
  // jsdom has no ResizeObserver or IntersectionObserver; Carousel and Marquee
  // measure with them as they mount.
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
  Element.prototype.scrollTo ??= function scrollTo() {};
});

let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
});

/** Mounts `component`, and hands it its props again, as deep copies, when asked. */
async function render(component: Component, props: Record<string, unknown>) {
  const current = shallowRef(props);
  const host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component, current.value) });
  app.mount(host);
  await nextTick();
  return {
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    async copy() {
      current.value = structuredClone(current.value);
      await nextTick();
      await nextTick();
    },
    async set(next: Record<string, unknown>) {
      current.value = { ...current.value, ...next };
      await nextTick();
      await nextTick();
    },
  };
}

/**
 * Focuses the first of `selector` (when it can take focus), hands the block a
 * deep copy of its props, and checks every element of `selector` is the one
 * it was, with focus where it was.
 */
async function keepsOnCopy(view: Awaited<ReturnType<typeof render>>, selector: string) {
  const before = view.all(selector);
  expect(before.length).toBeGreaterThan(0);
  before[0]!.focus();
  const focused = document.activeElement;
  await view.copy();
  const after = view.all(selector);
  expect(after).toHaveLength(before.length);
  after.forEach((el, index) => expect(el).toBe(before[index]));
  expect(document.activeElement).toBe(focused);
}

const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();

describe("the blocks keep their elements when handed equal data in new objects", () => {
  it("CategoryFilters keeps its checkboxes, radios and ranges", async () => {
    const view = await render(CategoryFilters, {
      variant: "inline",
      title: "Filters",
      groups: [
        {
          id: "colour",
          label: "Colour",
          type: "checkbox",
          options: [
            { value: "white", label: "White" },
            { value: "blue", label: "Blue" },
          ],
        },
        {
          id: "size",
          label: "Size",
          type: "radio",
          options: [
            { value: "s", label: "Small" },
            { value: "l", label: "Large" },
          ],
        },
        { id: "price", label: "Price", type: "range", min: 0, max: 100 },
      ],
      value: { colour: ["blue"], size: ["l"] },
    });
    expect(view.all('input[type="checkbox"]')).toHaveLength(2);
    expect(view.all('input[type="radio"]')).toHaveLength(2);
    await keepsOnCopy(view, 'input[type="checkbox"]');
    const radio = view.all('input[type="radio"]')[1]!;
    radio.focus();
    await keepsOnCopy(view, 'input[type="radio"]');
    await keepsOnCopy(view, ".block-category-filters__range [data-part='thumb']");
  });

  it("FeatureTabs keeps the open panel's action link, and updates it in place", async () => {
    const items = [
      { label: "Reports", title: "See it all", action: { label: "Read more", href: "#reports" } },
      { label: "Tasks", title: "Do it all" },
    ];
    const view = await render(FeatureTabs, { items });
    await keepsOnCopy(view, ".block-feature-tabs__action a");
    const [link] = view.all(".block-feature-tabs__action a");
    await view.set({
      items: [{ ...items[0], action: { label: "See reports", href: "#all" } }, items[1]],
    });
    expect(view.all(".block-feature-tabs__action a")[0]).toBe(link);
    expect(text(link)).toBe("See reports");
    expect(link!.getAttribute("href")).toBe("#all");
  });

  it("FeatureTabs keeps the accordion's action link", async () => {
    const view = await render(FeatureTabs, {
      variant: "accordion",
      items: [{ label: "Reports", action: { label: "Read more", href: "#reports" } }],
    });
    await keepsOnCopy(view, ".block-feature-tabs__action a");
  });

  it("Gallery keeps a carousel's lightbox buttons", async () => {
    const view = await render(Gallery, {
      variant: "carousel",
      lightbox: true,
      images: [
        { id: "a", src: "a.png", alt: "A" },
        { id: "b", src: "b.png", alt: "B" },
      ],
    });
    await keepsOnCopy(view, ".block-gallery__open");
  });

  it("HeaderNav keeps the links of a group in its sheet", async () => {
    const view = await render(HeaderNav, {
      defaultOpen: true,
      items: [
        { label: "Product", links: [{ label: "Reports", href: "#reports" }] },
        { label: "Pricing", href: "#pricing" },
      ],
    });
    await keepsOnCopy(view, ".block-header-nav__sheet-links a");
  });

  it("Pricing and ActivityFeed keep their links and buttons", async () => {
    const pricing = await render(Pricing, {
      title: "Plans",
      tiers: [{ id: "a", name: "A", price: { amount: "$0" }, action: { label: "Go", href: "#a" } }],
    });
    await keepsOnCopy(pricing, ".block-pricing__action a");
    app!.unmount();
    app = undefined;
    const feed = await render(ActivityFeed, {
      activatable: true,
      items: [
        { id: "a1", text: "Closed task 42", date: "Now", href: "#task-42" },
        { id: "a2", text: "Commented", date: "Then" },
      ],
    });
    await keepsOnCopy(feed, ".block-activity-feed__link");
  });

  it("LogoCloud keeps a marquee's logos", async () => {
    const view = await render(LogoCloud, {
      variant: "marquee",
      logos: [
        { name: "One", logo: "1" },
        { name: "Two", logo: "2" },
      ],
    });
    await keepsOnCopy(view, ".block-logo-cloud__logo");
  });

  it("Testimonials keeps a carousel's slides", async () => {
    const view = await render(Testimonials, {
      variant: "carousel",
      items: [
        { quote: "Good.", author: { name: "Vinny Rossi" } },
        { quote: "Fine.", author: { name: "Tony Soprano" } },
      ],
    });
    await keepsOnCopy(view, ".block-testimonials__slide");
  });

  it("ProductHeader keeps a carousel's pictures", async () => {
    const view = await render(ProductHeader, {
      title: "Lamp",
      price: { amount: "$10" },
      images: [
        { src: "a.png", alt: "A" },
        { src: "b.png", alt: "B" },
      ],
    });
    await keepsOnCopy(view, ".block-product-header__image");
  });
});
