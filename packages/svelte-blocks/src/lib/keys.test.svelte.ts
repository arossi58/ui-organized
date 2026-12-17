// Items with no id are keyed by their place, never by their content. Svelte
// throws `each_key_duplicate` on two equal keys, and an error in one block
// leaves the whole app blank: two gallery images with one `src` did that. So
// every list a block draws from the caller's items is given two items that are
// the same in everything, and must draw both.
import { flushSync, mount, tick, unmount, type Component } from "svelte";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  Awards,
  BillingOverview,
  BlogPosts,
  Careers,
  Changelog,
  Contact,
  DashboardPanel,
  Events,
  Gallery,
  LinkPage,
  Locations,
  Portfolio,
  ProfileHeader,
  Reviews,
  StatusPage,
  Team,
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
  Element.prototype.scrollTo ??= function () {};
  globalThis.matchMedia ??= (() => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof matchMedia;
});

const mounted: ReturnType<typeof mount>[] = [];
afterEach(() => {
  for (const app of mounted.splice(0)) unmount(app);
  document.body.innerHTML = "";
});

async function render(component: Component<any>, props: Record<string, unknown>) {
  const target = document.createElement("div");
  document.body.append(target);
  mounted.push(mount(component, { target, props }));
  flushSync();
  await tick();
  return target;
}

const twice = <T>(item: T): T[] => [item, { ...item }];
const count = (root: Element, selector: string) => root.querySelectorAll(selector).length;

describe("lists of items with no id", () => {
  it("Gallery draws two images with one src, as a grid and as a carousel", async () => {
    const images = twice({ src: "/same.jpg", alt: "The same picture" });
    const grid = await render(Gallery, { title: "Twice", images, lightbox: true });
    expect(count(grid, "li.block-gallery__item")).toBe(2);
    const carousel = await render(Gallery, { title: "Twice", images, variant: "carousel" });
    expect(count(carousel, "img.block-gallery__image")).toBe(2);
  });

  it("Testimonials draws two quotes by one author, as a carousel and a marquee", async () => {
    const items = twice({ quote: "Good.", author: { name: "Vinny Rossi" } });
    const carousel = await render(Testimonials, {
      title: "Said",
      variant: "carousel",
      perSlide: 1,
      items,
    });
    expect(carousel.textContent?.match(/Good\./g)?.length).toBeGreaterThanOrEqual(2);
    const marquee = await render(Testimonials, { title: "Said", variant: "marquee", items });
    expect(marquee.textContent?.match(/Good\./g)?.length).toBeGreaterThanOrEqual(2);
  });

  it.each([
    ["Awards", Awards, { title: "Won", items: twice({ title: "Best" }) }, ".block-awards__item"],
    [
      "Contact",
      Contact,
      { title: "Talk", fields: [], methods: twice({ title: "Email", description: "Write." }) },
      ".block-contact__method",
    ],
    [
      "BillingOverview",
      BillingOverview,
      {
        title: "Billing",
        plan: { name: "Team", price: "$1" },
        usageTitle: "Usage",
        usage: twice({ label: "Seats", value: 1, max: 2 }),
      },
      ".block-billing-overview__meter",
    ],
    [
      "DashboardPanel",
      DashboardPanel,
      { title: "Revenue", stats: twice({ label: "Revenue", value: "$1" }) },
      ".block-dashboard-panel__stat",
    ],
    [
      "LinkPage",
      LinkPage,
      {
        name: "Vinny",
        links: twice({ label: "Docs", href: "/docs" }),
        socials: twice({ label: "Mail", href: "/m" }),
      },
      ".block-link-page__link",
    ],
    ["Team", Team, { title: "Team", members: twice({ name: "Vinny Rossi" }) }, ".block-team__item"],
    [
      "Locations",
      Locations,
      { title: "Here", locations: twice({ name: "Studio", address: ["1 Street"] }) },
      ".block-location",
    ],
    [
      "Events",
      Events,
      { title: "Soon", events: twice({ title: "Meetup", date: "1 May" }) },
      ".block-event",
    ],
    [
      "StatusPage",
      StatusPage,
      { status: "not-found", title: "Gone", actions: twice({ label: "Home", href: "/" }) },
      ".block-status-page__actions > *",
    ],
    [
      "Portfolio",
      Portfolio,
      { title: "Work", items: twice({ title: "Ottermill", image: { src: "/o.png", alt: "" } }) },
      ".block-portfolio__item",
    ],
    [
      "ProfileHeader",
      ProfileHeader,
      { profile: { name: "Vinny" }, stats: twice({ label: "Projects", value: "2" }) },
      ".block-profile-header__stat",
    ],
    [
      "Reviews",
      Reviews,
      { title: "Rated", reviews: twice({ rating: 5, body: "Good.", author: { name: "Vinny" } }) },
      ".block-review",
    ],
    [
      "BlogPosts",
      BlogPosts,
      { title: "Posts", posts: twice({ title: "Notes", href: "/notes" }) },
      ".block-blog-posts__item",
    ],
    [
      "Changelog",
      Changelog,
      { title: "Changes", releases: twice({ version: "1.0.0" }) },
      ".block-changelog__release",
    ],
    [
      "Careers",
      Careers,
      { title: "Roles", departments: [], jobs: twice({ title: "Designer", href: "/d" }) },
      ".block-careers__job",
    ],
  ] as const)("%s draws both of two equal items", async (_, component, props, selector) => {
    const root = await render(component as Component<any>, props);
    expect(count(root, selector)).toBeGreaterThanOrEqual(2);
  });
});
