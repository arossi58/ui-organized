// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CallToAction,
  ComparisonTable,
  Container,
  FAQ,
  FeatureGrid,
  Footer,
  Grid,
  HeaderNav,
  Hero,
  LogoCloud,
  Metrics,
  Pricing,
  Prose,
  Section,
  SplitSection,
  Testimonials,
} from "./index.js";
import type {
  ComparisonGroup,
  ComparisonPlan,
  FAQItem,
  FeatureItem,
  FooterColumn,
  HeaderNavItem,
  LogoCloudItem,
  MetricItem,
  PricingPeriod,
  PricingTier,
  TestimonialItem,
} from "./index.js";
import { blockLink, blockLinkKey } from "./internal/link.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Pricing's period switch is a zag segment group, which finds its inputs by
// escaped id and measures its indicator; jsdom has neither CSS nor
// ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
// Testimonials' carousel is a zag carousel, which watches its slides scroll
// into view.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

let host: HTMLElement;
// Unmounted, not just removed: a portal (HeaderNav's sheet) lives outside the
// host and would otherwise outlast its test. Hydrated roots too: zag 1.49's
// segment group watches its container with a MutationObserver, and removing a
// still-mounted Pricing fired it after the environment had torn down.
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

describe("Section", () => {
  it("renders a section around a centred inner column", async () => {
    const el = await render(<Section aria-label="Features">Body</Section>);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md",
    );
    expect(section.getAttribute("aria-label")).toBe("Features");
    expect(section.hasAttribute("data-tone")).toBe(false);
    const inner = section.firstElementChild!;
    expect(inner.className).toBe("block-container block-container--lg block-section__inner");
    expect(inner.textContent).toBe("Body");
  });

  it("marks an inverse section with the tokens' attribute", async () => {
    const el = await render(<Section tone="inverse">Body</Section>);
    const section = el.querySelector("section")!;
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.classList.contains("block-section--inverse")).toBe(true);
  });

  it("styles subtle by class alone", async () => {
    const el = await render(<Section tone="subtle" padding="lg" width="sm" />);
    const section = el.querySelector("section")!;
    expect(section.hasAttribute("data-tone")).toBe(false);
    expect(section.classList.contains("block-section--subtle")).toBe(true);
    expect(section.classList.contains("block-section--padding-lg")).toBe(true);
    expect(section.firstElementChild!.classList.contains("block-container--sm")).toBe(true);
  });

  it("styles none by class alone, with no surface of its own", async () => {
    const el = await render(<Section tone="none">Body</Section>);
    const section = el.querySelector("section")!;
    expect(section.hasAttribute("data-tone")).toBe(false);
    expect(section.classList.contains("block-section--none")).toBe(true);
  });

  it("renders the render element as the host, keeping both classes", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Section ref={ref} tone="inverse" className="mine" render={<footer className="theirs" />}>
        Legal
      </Section>,
    );
    const footer = el.querySelector("footer")!;
    expect(el.querySelector("section")).toBeNull();
    expect(footer.className).toBe(
      "block-section block-section--inverse block-section--padding-md mine theirs",
    );
    expect(footer.getAttribute("data-tone")).toBe("inverse");
    expect(footer.querySelector(".block-section__inner")!.textContent).toBe("Legal");
    expect(ref.current).toBe(footer);
  });

  it("forwards its ref to the section", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(<Section ref={ref} />);
    expect(ref.current).toBe(el.querySelector("section"));
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <Section tone="inverse" id="cta">
        <Grid columns={2}>
          <div>A</div>
          <div>B</div>
        </Grid>
      </Section>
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

describe("Container", () => {
  it("renders a div of the chosen width", async () => {
    const el = await render(<Container width="md" className="x" />);
    expect(el.firstElementChild!.tagName).toBe("DIV");
    expect(el.firstElementChild!.className).toBe("block-container block-container--md x");
  });

  it("defaults to lg and takes a render element", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Container ref={ref} render={<main />}>
        Page
      </Container>,
    );
    const main = el.querySelector("main")!;
    expect(main.className).toBe("block-container block-container--lg");
    expect(main.textContent).toBe("Page");
    expect(ref.current).toBe(main);
  });
});

describe("Grid", () => {
  it("defaults to three columns and the md gap", async () => {
    const el = await render(<Grid />);
    expect(el.firstElementChild!.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md",
    );
  });

  it("renders as a list when asked", async () => {
    const el = await render(
      <Grid columns={4} gap="lg" render={<ul />}>
        <li>One</li>
        <li>Two</li>
      </Grid>,
    );
    const list = el.querySelector("ul")!;
    expect(list.className).toBe("block-grid block-grid--cols-4 block-grid--gap-lg");
    expect(list.querySelectorAll("li")).toHaveLength(2);
  });
});

describe("SplitSection", () => {
  const media = <img src="/hero.png" alt="A dashboard" />;

  it("puts the text first and the media after it", async () => {
    const el = await render(
      <SplitSection
        eyebrow="Analytics"
        title="See every order"
        description="Live."
        actions={<button type="button">Start</button>}
        media={media}
      >
        <ul>
          <li>Exports</li>
        </ul>
      </SplitSection>,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-split block-split--media-end block-split--align-center",
    );
    const layout = section.querySelector(".block-section__inner > .block-split__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-split__body",
      "block-split__media",
    ]);
    const body = layout.querySelector(".block-split__body")!;
    expect(body.querySelector(".section-header--lg .section-header__eyebrow")!.textContent).toBe(
      "Analytics",
    );
    // The actions sit in their own row under the header, not inside it.
    expect([...body.children].map((c) => c.className.split(" ")[0])).toEqual([
      "section-header",
      "block-split__actions",
      "block-split__content",
    ]);
    expect(body.querySelector(".section-header__actions")).toBeNull();
    expect(body.querySelector(".block-split__actions button")!.textContent).toBe("Start");
    expect(body.querySelector(".block-split__content li")!.textContent).toBe("Exports");
    expect(layout.querySelector(".block-split__media img")!.getAttribute("alt")).toBe(
      "A dashboard",
    );
  });

  it("is named by its title", async () => {
    const el = await render(
      <SplitSection title="See every order" media={media} headingLevel={3} />,
    );
    const section = el.querySelector("section")!;
    const title = el.querySelector("h3")!;
    expect(title.textContent).toBe("See every order");
    expect(document.getElementById(section.getAttribute("aria-labelledby")!)!.closest("h3")).toBe(
      title,
    );
  });

  it("keeps a name the caller gives it", async () => {
    const el = await render(
      <SplitSection aria-label="Orders" title="See every order" media={media} />,
    );
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Orders");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("moves the media by class for start, and first in the document for top", async () => {
    const start = await render(
      <SplitSection title="A" media={media} mediaPosition="start" align="start" />,
    );
    const layoutStart = start.querySelector(".block-split__layout")!;
    expect(layoutStart.firstElementChild!.className).toBe("block-split__body");
    expect(start.querySelector("section")!.classList.contains("block-split--media-start")).toBe(
      true,
    );
    expect(start.querySelector("section")!.classList.contains("block-split--align-start")).toBe(
      true,
    );
    host.remove();

    const top = await render(<SplitSection title="A" media={media} mediaPosition="top" />);
    expect(top.querySelector(".block-split__layout")!.firstElementChild!.className).toBe(
      "block-split__media",
    );
  });

  it("leaves out the content wrapper without children, and passes tone and ref through", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(<SplitSection ref={ref} tone="inverse" title="A" media={media} />);
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.querySelector(".block-split__content")).toBeNull();
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <SplitSection title="See every order" media={media} mediaPosition="top" />;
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

describe("blockLink", () => {
  it("renders a plain link as a link-neutral anchor", async () => {
    const el = await render(
      <>{blockLink({ label: "Pricing", href: "/pricing", current: true })}</>,
    );
    const a = el.querySelector("a")!;
    expect(a.getAttribute("href")).toBe("/pricing");
    expect(a.getAttribute("aria-current")).toBe("page");
    expect(a.hasAttribute("data-block-link")).toBe(true);
    expect(a.className).toContain("btn--link-neutral");
  });

  it("renders the link's own element and keeps its click handler", async () => {
    const own = vi.fn();
    const track = vi.fn();
    const el = await render(
      <>
        {blockLink({
          label: "Sign up",
          href: "/ignored",
          render: <button type="button" onClick={own} />,
          onClick: track,
        })}
      </>,
    );
    const button = el.querySelector("button")!;
    expect(button.hasAttribute("href")).toBe(false);
    await act(async () => button.click());
    expect(track).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("falls back to the block's renderLink, then to a plain anchor", async () => {
    const renderLink = (link: { href?: string }) =>
      // Button's clone replaces the element's children with the link's label.
      link.href === "/docs" ? (
        <a href="/docs" data-router="">
          placeholder
        </a>
      ) : undefined;
    const el = await render(
      <>
        {blockLink({ label: "Docs", href: "/docs" }, renderLink)}
        {blockLink({ label: "Blog", href: "/blog" }, renderLink)}
      </>,
    );
    const [docs, blog] = [...el.querySelectorAll("a")];
    expect(docs!.hasAttribute("data-router")).toBe(true);
    expect(blog!.hasAttribute("data-router")).toBe(false);
    expect(blog!.getAttribute("href")).toBe("/blog");
  });

  it("lets the caller pick the intent", async () => {
    const el = await render(
      <>{blockLink({ label: "Start", href: "/start" }, undefined, { intent: "primary" })}</>,
    );
    expect(el.querySelector("a")!.className).toContain("btn--primary");
  });

  it("keys links by id, then a string label, then position", () => {
    expect(blockLinkKey({ id: "a", label: "A" }, 0)).toBe("a");
    expect(blockLinkKey({ label: "Docs" }, 1)).toBe("Docs");
    expect(blockLinkKey({ label: <span>Docs</span> }, 2)).toBe("2");
  });
});

describe("Hero", () => {
  const media = <img src="/hero.png" alt="A dashboard" />;

  it("stacks the badge, title, lead, actions, proof and media, in that order", async () => {
    const el = await render(
      <Hero
        badge={<span>New</span>}
        title="Every order in one place"
        description="Live totals, with nothing to refresh."
        actions={<button type="button">Start</button>}
        media={media}
      >
        <p>Trusted by 2,000 teams</p>
      </Hero>,
    );
    const section = el.querySelector("section")!;
    // A hero takes the large padding by default, and centres.
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-lg block-hero block-hero--center",
    );
    const layout = section.querySelector(".block-section__inner > .block-hero__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-hero__body",
      "block-hero__media",
    ]);
    const body = layout.querySelector(".block-hero__body")!;
    expect([...body.children].map((c) => c.className)).toEqual([
      "block-hero__heading",
      "block-hero__actions",
      "block-hero__content",
    ]);
    const heading = body.querySelector(".block-hero__heading")!;
    expect([...heading.children].map((c) => c.tagName)).toEqual(["DIV", "H1", "P"]);
    expect(heading.querySelector(".block-hero__badge")!.textContent).toBe("New");
    expect(heading.querySelector("h1")!.className).toBe(
      "block-hero__title text-strong-display-medium",
    );
    expect(heading.querySelector("p")!.className).toBe(
      "block-hero__description text-default-body-large",
    );
    expect(body.querySelector(".block-hero__content p")!.textContent).toBe(
      "Trusted by 2,000 teams",
    );
    expect(layout.querySelector(".block-hero__media img")!.getAttribute("alt")).toBe("A dashboard");
  });

  it("is named by its title, at the heading level it is given", async () => {
    const el = await render(<Hero title="Every order" />);
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-labelledby")).toBe(el.querySelector("h1")!.id);
    host.remove();

    const h2 = await render(<Hero title="Every order" headingLevel={2} />);
    expect(h2.querySelector("h1")).toBeNull();
    expect(h2.querySelector("h2")!.textContent).toBe("Every order");
  });

  it("keeps a name the caller gives it", async () => {
    const el = await render(<Hero aria-labelledby="page-title" title="Every order" />);
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-labelledby")).toBe("page-title");
  });

  it("renders only the parts it is given", async () => {
    const el = await render(<Hero align="start" title="Every order" />);
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-hero--start")).toBe(true);
    expect(section.querySelector(".block-hero__layout")!.children).toHaveLength(1);
    expect(section.querySelector(".block-hero__body")!.children).toHaveLength(1);
    expect(section.querySelector(".block-hero__heading")!.children).toHaveLength(1);
  });

  it("passes tone, padding and ref through", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(<Hero ref={ref} tone="inverse" padding="md" title="A" media={media} />);
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.classList.contains("block-section--padding-md")).toBe(true);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <Hero align="start" badge={<span>New</span>} title="Every order" media={media}>
        <p>Proof</p>
      </Hero>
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

describe("FeatureGrid", () => {
  const Bolt = (props: Record<string, unknown>) => <svg data-icon="bolt" {...props} />;
  const items: FeatureItem[] = [
    {
      title: "Live totals",
      description: "Updated as orders arrive.",
      icon: Bolt,
      action: { label: "Read the guide", href: "/guide" },
    },
    { title: "Exports", description: "CSV on a schedule." },
    { title: "Alerts", span: { columns: 4, rows: 2 } },
  ];

  it("lists its features under a heading that names the section", async () => {
    const el = await render(
      <FeatureGrid eyebrow="Features" title="Everything in one place" items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-feature-grid block-feature-grid--plain block-feature-grid--align-start",
    );
    const layout = section.querySelector(".block-section__inner > .block-feature-grid__layout")!;
    const title = layout.querySelector(".section-header--lg h2")!;
    expect(title.textContent).toBe("Everything in one place");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const list = layout.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-lg block-feature-grid__list",
    );
    const features = [...list.children];
    expect(features.map((li) => li.tagName)).toEqual(["LI", "LI", "LI"]);
    // A plain grid draws no cards, and ignores a bento span.
    expect(features[2]!.className).toBe("block-feature");
    expect(list.querySelector(".card")).toBeNull();

    const body = features[0]!.querySelector(".block-feature__body")!;
    expect([...body.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-feature__icon",
      "block-feature__title",
      "block-feature__description",
      "block-feature__action",
    ]);
    expect(body.querySelector("h3")!.textContent).toBe("Live totals");
    expect(body.querySelector(".block-feature__icon svg[data-icon='bolt']")).not.toBeNull();
    const link = body.querySelector<HTMLAnchorElement>(".block-feature__action a")!;
    expect(link.getAttribute("href")).toBe("/guide");
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect(features[1]!.querySelector(".block-feature__action")).toBeNull();
  });

  it("puts each feature in a card, media first, for cards and bento", async () => {
    const el = await render(
      <FeatureGrid
        variant="bento"
        columns={3}
        title="Features"
        items={[{ title: "Live totals", media: <img src="/a.png" alt="" /> }, ...items.slice(1)]}
      />,
    );
    const list = el.querySelector("ul")!;
    expect(list.classList.contains("block-grid--gap-md")).toBe(true);
    const cards = [...list.querySelectorAll(":scope > li > .card.block-feature__card")];
    expect(cards).toHaveLength(3);
    expect([...cards[0]!.children].map((c) => c.className)).toEqual([
      "block-feature__media",
      "block-feature__body",
    ]);
    // A span of 4 in a three-column grid is clamped to 3.
    expect(list.children[2]!.className).toBe(
      "block-feature block-feature--span-3 block-feature--rows-2",
    );
  });

  it("drops the heading without a title, and keeps the items' level in step", async () => {
    const bare = await render(<FeatureGrid aria-label="Features" items={items} />);
    expect(bare.querySelector(".section-header")).toBeNull();
    expect(bare.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
    expect(bare.querySelectorAll("ul h2")).toHaveLength(3);
    host.remove();

    const nested = await render(<FeatureGrid title="Features" headingLevel={3} items={items} />);
    expect(nested.querySelector(".section-header h3")!.textContent).toBe("Features");
    expect(nested.querySelectorAll("ul h4")).toHaveLength(3);
  });

  it("centres the heading and features, and renders a footer under the grid", async () => {
    const el = await render(
      <FeatureGrid align="center" title="Features" items={items} footer={<p>See all</p>} />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-feature-grid--align-center")).toBe(true);
    expect(section.querySelector(".section-header")!.className).toContain("center");
    const layout = section.querySelector(".block-feature-grid__layout")!;
    expect(layout.lastElementChild!.className).toBe("block-feature-grid__footer");
    expect(layout.lastElementChild!.textContent).toBe("See all");
  });

  it("renders actions through renderLink, chaining both click handlers", async () => {
    const linkClick = vi.fn();
    const ownClick = vi.fn();
    const el = await render(
      <FeatureGrid
        title="Features"
        items={[{ title: "A", action: { label: "More", href: "/a", onClick: linkClick } }]}
        renderLink={(link) => <button type="button" onClick={ownClick} data-to={link.href} />}
      />,
    );
    const button = el.querySelector<HTMLButtonElement>(".block-feature__action button")!;
    expect(button.getAttribute("data-to")).toBe("/a");
    await act(async () => button.click());
    expect(linkClick).toHaveBeenCalledTimes(1);
    expect(ownClick).toHaveBeenCalledTimes(1);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <FeatureGrid variant="cards" title="Features" items={items} />;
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

describe("Metrics", () => {
  const items: MetricItem[] = [
    {
      label: "Teams on board",
      value: "12,400",
      delta: "+18%",
      trend: "up",
      description: "this year",
    },
    { label: "Uptime", value: "99.98%" },
    {
      id: "wait",
      label: "Median reply",
      value: "4 min",
      delta: "-2 min",
      trend: "down",
      sentiment: "positive",
    },
  ];

  it("lists its numbers as Stats under a heading that names the section", async () => {
    const el = await render(
      <Metrics eyebrow="By the numbers" title="Built to last" items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-metrics block-metrics--plain block-metrics--align-start",
    );
    const layout = section.querySelector(".block-section__inner > .block-metrics__layout")!;
    const title = layout.querySelector(".section-header--lg h2")!;
    expect(title.textContent).toBe("Built to last");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    // A column per number by default.
    const list = layout.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-lg block-metrics__list",
    );
    const stats = [...list.querySelectorAll(":scope > li.block-metrics__item > .stat")];
    expect(stats).toHaveLength(3);
    // Plain: large Stats with no Card.
    expect(stats[0]!.className).toContain("stat--lg");
    expect(list.querySelector(".card")).toBeNull();
    expect(stats[0]!.querySelector(".stat__label")!.textContent).toBe("Teams on board");
    expect(stats[0]!.querySelector(".stat__value")!.textContent).toBe("12,400");
    expect(stats[0]!.querySelector(".stat__delta")!.textContent).toBe("Increase, +18%");
    expect(stats[0]!.querySelector(".stat__description")!.textContent).toBe("this year");
    expect(stats[1]!.querySelector(".stat__footer")).toBeNull();
  });

  it("puts each number in a card, and takes its columns from the caller", async () => {
    const el = await render(
      <Metrics variant="cards" columns={4} aria-label="Numbers" items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(section.querySelector(".section-header")).toBeNull();
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.getAttribute("aria-label")).toBe("Numbers");
    const list = section.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-4 block-grid--gap-md block-metrics__list",
    );
    expect(list.querySelectorAll(":scope > li > .stat.card")).toHaveLength(3);
  });

  it("gives two numbers two columns and caps many at four", async () => {
    const two = await render(<Metrics aria-label="Numbers" items={items.slice(0, 1)} />);
    expect(two.querySelector("ul")!.classList.contains("block-grid--cols-2")).toBe(true);
    host.remove();
    const many = [...items, ...items].map((item, i) => ({ ...item, id: String(i) }));
    const six = await render(<Metrics aria-label="Numbers" items={many} />);
    expect(six.querySelector("ul")!.classList.contains("block-grid--cols-4")).toBe(true);
    expect(six.querySelectorAll("li")).toHaveLength(6);
  });

  it("centres the heading and numbers, and renders a footer under them", async () => {
    const el = await render(
      <Metrics align="center" title="Numbers" items={items} footer={<p>Source: our logs</p>} />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-metrics--align-center")).toBe(true);
    expect(section.querySelector(".section-header")!.className).toContain("center");
    const layout = section.querySelector(".block-metrics__layout")!;
    expect(layout.lastElementChild!.className).toBe("block-metrics__footer");
    expect(layout.lastElementChild!.textContent).toBe("Source: our logs");
  });

  it("forwards its ref, tone and padding to the section", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Metrics ref={ref} tone="inverse" padding="lg" title="Numbers" items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.classList.contains("block-section--padding-lg")).toBe(true);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <Metrics variant="cards" title="Numbers" items={items} />;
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

describe("Pricing", () => {
  const periods: PricingPeriod[] = [
    { id: "month", label: "Monthly" },
    { id: "year", label: "Yearly", badge: "Save 20%" },
  ];
  const tiers: PricingTier[] = [
    {
      id: "starter",
      name: "Starter",
      description: "For one shop.",
      price: { amount: "$0", unit: "/ month" },
      features: ["One shop", "Daily exports"],
      action: { label: "Start free", href: "/signup" },
    },
    {
      id: "growth",
      name: "Growth",
      badge: "Most popular",
      highlighted: true,
      price: {
        month: { amount: "$12", unit: "/ month" },
        year: { amount: "$120", unit: "/ year", note: "Billed yearly" },
      },
      features: ["Five shops", "Hourly exports", "Alerts"],
      action: { label: "Choose Growth", href: "/signup?plan=growth" },
    },
    {
      id: "scale",
      name: "Scale",
      price: { month: { amount: "$40" } },
      action: { label: "Talk to us", href: "/contact", intent: "tertiary" },
    },
  ];

  const amounts = (el: HTMLElement) =>
    [...el.querySelectorAll(".block-pricing__tier")].map(
      (li) => li.querySelector(".block-pricing__amount")?.textContent ?? null,
    );
  const radio = (el: HTMLElement, value: string) =>
    el.querySelector<HTMLInputElement>(`.block-pricing__period input[value="${value}"]`)!;

  it("lists its tiers as cards under a heading that names the section", async () => {
    const el = await render(
      <Pricing eyebrow="Pricing" title="Plans for every shop" tiers={tiers} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-pricing block-pricing--align-center",
    );
    const title = section.querySelector(".section-header--lg h2")!;
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    // One period or none: no switch.
    expect(section.querySelector(".block-pricing__period")).toBeNull();

    const list = section.querySelector("ul.block-pricing__tiers")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-pricing__tiers",
    );
    const cards = [...list.querySelectorAll(":scope > li > .card.block-pricing__card")];
    expect(cards).toHaveLength(3);
    expect([...cards[1]!.children].map((c) => c.className)).toEqual([
      "block-pricing__header",
      "block-pricing__price",
      "block-pricing__features",
      "block-pricing__action",
    ]);
    expect([...list.querySelectorAll("h3")].map((h) => h.textContent)).toEqual([
      "Starter",
      "Growth",
      "Scale",
    ]);
    expect(cards[1]!.querySelector(".block-pricing__name-row .tag")!.textContent).toBe(
      "Most popular",
    );
    // A record price with no period shows its first entry.
    expect(amounts(el)).toEqual(["$0", "$12", "$40"]);
    expect(cards[0]!.querySelector(".block-pricing__unit")!.textContent).toBe("/ month");
    expect(cards[2]!.querySelector(".block-pricing__features")).toBeNull();
    expect(
      cards[1]!.querySelectorAll(".block-pricing__feature .block-pricing__check"),
    ).toHaveLength(3);

    // The highlighted tier is raised, and its button primary; the rest are secondary.
    expect(list.children[1]!.className).toBe(
      "block-pricing__tier block-pricing__tier--highlighted",
    );
    expect(cards[1]!.classList.contains("card--elevated")).toBe(true);
    expect(cards[0]!.classList.contains("card--default")).toBe(true);
    const buttons = cards.map(
      (c) => c.querySelector<HTMLAnchorElement>(".block-pricing__action a")!,
    );
    expect(buttons.map((b) => b.getAttribute("href"))).toEqual([
      "/signup",
      "/signup?plan=growth",
      "/contact",
    ]);
    expect(buttons[0]!.className).toContain("secondary");
    expect(buttons[1]!.className).toContain("primary");
    expect(buttons[2]!.className).toContain("tertiary");
  });

  it("switches every tier's price with the period, and shows the period's badge", async () => {
    const onPeriodChange = vi.fn();
    const el = await render(
      <Pricing title="Plans" tiers={tiers} periods={periods} onPeriodChange={onPeriodChange} />,
    );
    const group = el.querySelector(".block-pricing__period [role='radiogroup']")!;
    expect(group.getAttribute("aria-label")).toBe("Billing period");
    expect(amounts(el)).toEqual(["$0", "$12", "$40"]);
    expect(el.querySelector(".block-pricing__period .tag")).toBeNull();

    await act(async () => radio(el, "year").click());
    expect(onPeriodChange).toHaveBeenCalledWith("year");
    // Scale has no yearly price, so it shows none rather than the monthly one.
    expect(amounts(el)).toEqual(["$0", "$120", null]);
    expect(el.querySelector(".block-pricing__note")!.textContent).toBe("Billed yearly");
    expect(el.querySelector(".block-pricing__period .tag")!.textContent).toBe("Save 20%");
  });

  it("follows a controlled period", async () => {
    const onPeriodChange = vi.fn();
    const el = await render(
      <Pricing
        title="Plans"
        tiers={tiers}
        periods={periods}
        period="year"
        onPeriodChange={onPeriodChange}
        periodLabel="Billing"
      />,
    );
    expect(amounts(el)[1]).toBe("$120");
    expect(el.querySelector("[role='radiogroup']")!.getAttribute("aria-label")).toBe("Billing");
    await act(async () => radio(el, "month").click());
    expect(onPeriodChange).toHaveBeenCalledWith("month");
    expect(amounts(el)[1]).toBe("$120");
  });

  it("reports the chosen tier and period after the action's own click", async () => {
    const calls: string[] = [];
    const el = await render(
      <Pricing
        title="Plans"
        tiers={[{ ...tiers[1]!, action: { label: "Choose", onClick: () => calls.push("action") } }]}
        periods={periods}
        defaultPeriod="year"
        onTierSelect={(id, period) => calls.push(`${id}:${period}`)}
        renderLink={() => <button type="button" onClick={() => calls.push("element")} />}
      />,
    );
    expect(el.querySelector("ul.block-pricing__tiers")!.className).toContain("block-grid--cols-1");
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".block-pricing__action button")!.click(),
    );
    expect(calls).toEqual(["action", "growth:year", "element"]);
  });

  it("drops the heading without a title, and keeps the tiers' level in step", async () => {
    const bare = await render(<Pricing aria-label="Plans" tiers={tiers} align="start" />);
    expect(bare.querySelector(".section-header")).toBeNull();
    expect(bare.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
    expect(bare.querySelector("section")!.className).toContain("block-pricing--align-start");
    expect(bare.querySelectorAll("ul h2")).toHaveLength(3);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <Pricing title="Plans" tiers={tiers} periods={periods} />;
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

describe("CallToAction", () => {
  const actions = (
    <>
      <button type="button">Start for free</button>
      <a href="/sales">Talk to us</a>
    </>
  );

  it("centres a heading that names the section over its actions", async () => {
    const el = await render(
      <CallToAction
        eyebrow="Ready?"
        title="Start building today"
        description="Free for your first project."
        actions={actions}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-cta block-cta--plain block-cta--align-center",
    );
    const layout = section.querySelector(
      ".block-section__inner > .block-cta__panel > .block-cta__layout",
    )!;
    const header = layout.firstElementChild!;
    expect(header.className).toContain("section-header--lg");
    expect(header.className).toContain("center");
    const title = header.querySelector("h2")!;
    expect(title.textContent).toBe("Start building today");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    // The heading comes before the actions in the document.
    const aside = layout.lastElementChild!;
    expect(aside.className).toBe("block-cta__aside");
    expect(aside.children).toHaveLength(1);
    expect(aside.querySelector(".block-cta__actions")!.textContent).toBe(
      "Start for freeTalk to us",
    );
    expect(section.querySelector(".block-cta__media")).toBeNull();
  });

  it("puts a form above the actions, and media under the row", async () => {
    const el = await render(
      <CallToAction
        align="start"
        title="Notes, once a month"
        form={
          <form aria-label="Newsletter">
            <input type="email" aria-label="Email address" />
            <button type="submit">Subscribe</button>
          </form>
        }
        actions={<a href="/archive">Read past notes</a>}
        media={<img src="data:," alt="" />}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-cta--align-start")).toBe(true);
    expect(section.querySelector(".section-header")!.className).not.toContain("center");
    const aside = section.querySelector(".block-cta__aside")!;
    expect([...aside.children].map((c) => c.className)).toEqual([
      "block-cta__form",
      "block-cta__actions",
    ]);
    expect(aside.querySelector(".block-cta__form > form")!.getAttribute("aria-label")).toBe(
      "Newsletter",
    );
    const panel = section.querySelector(".block-cta__panel")!;
    expect(panel.lastElementChild!.className).toBe("block-cta__media");
    expect(panel.lastElementChild!.querySelector("img")).not.toBeNull();
  });

  it("draws a card, and leaves the aside out with nothing to put in it", async () => {
    const el = await render(<CallToAction variant="card" title="Questions?" />);
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-cta--card")).toBe(true);
    expect(section.querySelector(".block-cta__aside")).toBeNull();
  });

  it("forwards its ref, tone, padding and a caller's name", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <CallToAction
        ref={ref}
        tone="inverse"
        padding="lg"
        aria-label="Sign up"
        headingLevel={3}
        title="Start building today"
        actions={actions}
      />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.classList.contains("block-section--padding-lg")).toBe(true);
    expect(section.getAttribute("aria-label")).toBe("Sign up");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector("h3")!.textContent).toBe("Start building today");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <CallToAction variant="card" title="Start building today" actions={actions} />;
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

describe("FAQ", () => {
  const items: FAQItem[] = [
    { id: "trial", question: "Is there a free trial?", answer: "Yes, for 30 days." },
    { id: "cancel", question: "Can I cancel at any time?", answer: "Yes, from your settings." },
    {
      id: "invoice",
      question: "Do you send invoices?",
      answer: "Every month, by email.",
      disabled: true,
    },
  ];

  it("centres a heading that names the section over its questions", async () => {
    const el = await render(
      <FAQ
        eyebrow="Support"
        title="Questions, answered"
        description="The things people ask first."
        items={items}
        footer={<p>Still stuck? Write to us.</p>}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-faq block-faq--stacked",
    );
    const layout = section.querySelector(".block-section__inner > .block-faq__layout")!;
    const [intro, body] = [...layout.children];
    expect(intro!.className).toBe("block-faq__intro");
    const header = intro!.firstElementChild!;
    expect(header.className).toContain("section-header--lg");
    expect(header.className).toContain("center");
    const title = header.querySelector("h2")!;
    expect(title.textContent).toBe("Questions, answered");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(intro!.querySelector(".block-faq__actions")).toBeNull();

    // Each question is an h3 holding its button, under the section's h2.
    expect(body!.className).toBe("block-faq__body");
    const list = body!.firstElementChild!;
    expect(list.className).toContain("accordion");
    expect(list.className).toContain("block-faq__list");
    const questions = [...list.querySelectorAll("h3 > button")];
    expect(questions.map((q) => q.textContent)).toEqual([
      "Is there a free trial?",
      "Can I cancel at any time?",
      "Do you send invoices?",
    ]);
    expect(questions.every((q) => q.getAttribute("aria-expanded") === "false")).toBe(true);
    expect(questions[2]!.hasAttribute("disabled")).toBe(true);
    expect(body!.lastElementChild!.className).toBe("block-faq__footer");
    expect(body!.lastElementChild!.textContent).toBe("Still stuck? Write to us.");
  });

  it("puts the heading and its actions beside the questions, and reports what opens", async () => {
    const onOpenChange = vi.fn();
    const el = await render(
      <FAQ
        layout="split"
        title="Questions, answered"
        actions={<a href="/help">Visit the help centre</a>}
        items={items}
        multiple={false}
        defaultOpen={["trial"]}
        onOpenChange={onOpenChange}
        accordionVariant="separated"
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-faq--split")).toBe(true);
    const intro = section.querySelector(".block-faq__intro")!;
    expect(intro.firstElementChild!.className).not.toContain("center");
    // The actions sit under the heading, not beside it in SectionHeader's row.
    expect(intro.querySelector(".section-header__actions")).toBeNull();
    expect(intro.lastElementChild!.className).toBe("block-faq__actions");
    expect(intro.lastElementChild!.textContent).toBe("Visit the help centre");

    const list = section.querySelector(".block-faq__list")!;
    expect(list.className).toContain("accordion--separated");
    const [trial, cancel] = [...list.querySelectorAll<HTMLButtonElement>("h3 > button")];
    expect(trial!.getAttribute("aria-expanded")).toBe("true");
    // Zag takes a click only on a focused trigger; a browser focuses it on press.
    await act(async () => cancel!.focus());
    await act(async () => cancel!.click());
    expect(onOpenChange).toHaveBeenLastCalledWith(["cancel"]);
    expect(cancel!.getAttribute("aria-expanded")).toBe("true");
    // One at a time: opening one closes the other.
    expect(trial!.getAttribute("aria-expanded")).toBe("false");
  });

  it("forwards its ref, tone, padding and a caller's name", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <FAQ
        ref={ref}
        tone="subtle"
        padding="lg"
        aria-label="Help"
        headingLevel={3}
        title="Questions, answered"
        items={items}
        open={["cancel"]}
      />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.classList.contains("block-section--subtle")).toBe(true);
    expect(section.classList.contains("block-section--padding-lg")).toBe(true);
    expect(section.getAttribute("aria-label")).toBe("Help");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".section-header h3")!.textContent).toBe("Questions, answered");
    // The questions follow the title down a level, and stay under it.
    expect(section.querySelectorAll(".block-faq__list h3")).toHaveLength(0);
    const expanded = [...section.querySelectorAll(".block-faq__list h4 > button")].map((q) =>
      q.getAttribute("aria-expanded"),
    );
    expect(expanded).toEqual(["false", "true", "false"]);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <FAQ layout="split" title="Questions, answered" items={items} />;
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

describe("LogoCloud", () => {
  const svg = (label: string) => (
    <svg viewBox="0 0 120 32" aria-hidden="true">
      <text x="0" y="24">
        {label}
      </text>
    </svg>
  );
  const logos: LogoCloudItem[] = [
    { name: "Northwind", logo: svg("NW") },
    { id: "lumen", name: "Lumen", logo: svg("LU"), href: "/customers/lumen" },
    { name: "Quarry", logo: svg("QU") },
    { name: "Fieldwork", logo: svg("FW") },
    { name: "Atlas", logo: svg("AT") },
  ];

  it("centres a title that names the section over a list of named logos", async () => {
    const el = await render(<LogoCloud title="Trusted by 4,000 teams" logos={logos} />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-logo-cloud block-logo-cloud--grid block-logo-cloud--align-center",
    );
    const layout = section.querySelector(".block-section__inner > .block-logo-cloud__layout")!;
    const title = layout.firstElementChild!;
    expect(title.tagName).toBe("H2");
    expect(title.textContent).toBe("Trusted by 4,000 teams");
    expect(section.getAttribute("aria-labelledby")).toBe(title.id);

    // A column per logo, up to six.
    const list = layout.lastElementChild!;
    expect(list.tagName).toBe("UL");
    expect(list.className).toBe("block-logo-cloud__list block-logo-cloud__list--cols-5");
    const items = [...list.children];
    expect(items.every((li) => li.className === "block-logo-cloud__item")).toBe(true);
    const names = [...list.querySelectorAll('[role="img"]')].map((m) =>
      m.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Northwind", "Lumen", "Quarry", "Fieldwork", "Atlas"]);

    // Only the logo with an href is a link, named by the logo inside it.
    const links = list.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("/customers/lumen");
    expect(links[0]!.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("Lumen");
    expect(items[0]!.querySelector("a, button")).toBeNull();
  });

  it("scrolls the logos in a marquee beside a title at the start, never as links", async () => {
    const el = await render(
      <LogoCloud variant="marquee" align="start" title="As seen in" logos={logos} speed={20} />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-logo-cloud--marquee")).toBe(true);
    expect(section.classList.contains("block-logo-cloud--align-start")).toBe(true);
    expect(section.querySelector("ul")).toBeNull();
    const marquee = section.querySelector(".block-logo-cloud__layout > .marquee")!;
    expect(marquee.classList.contains("block-logo-cloud__marquee")).toBe(true);
    const first = [...marquee.querySelectorAll('[role="img"]')]
      .slice(0, logos.length)
      .map((m) => m.getAttribute("aria-label"));
    expect(first).toEqual(["Northwind", "Lumen", "Quarry", "Fieldwork", "Atlas"]);
    expect(section.querySelector("a")).toBeNull();
  });

  it("takes its columns, a name with no title, its ref and its tone", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <LogoCloud ref={ref} tone="subtle" aria-label="Customers" columns={3} logos={logos} />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.classList.contains("block-section--subtle")).toBe(true);
    expect(section.getAttribute("aria-label")).toBe("Customers");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector("h2")).toBeNull();
    expect(section.querySelector("ul")!.className).toContain("block-logo-cloud__list--cols-3");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["grid", "marquee"] as const) {
      const ui = <LogoCloud variant={variant} title="Trusted by 4,000 teams" logos={logos} />;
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

describe("Testimonials", () => {
  const items: TestimonialItem[] = [
    {
      quote: "We shipped the redesign a month early.",
      author: { name: "Rowan Hale", description: "Design lead, Ottermill", avatar: "/rowan.png" },
      rating: 4,
      logo: <img src="/ottermill.svg" alt="" />,
    },
    {
      id: "iris",
      quote: (
        <>
          <p>Our handoffs got quieter.</p>
          <p>Nobody asks which grey any more.</p>
        </>
      ),
      author: { name: "Iris Okafor", description: "Engineer, Tidewell" },
    },
    { quote: "It just follows our theme.", author: { name: "Sam Whitby" }, rating: 5 },
  ];
  const figures = (root: Element) => [...root.querySelectorAll("figure.block-testimonial")];

  it("puts each quote in a card in a grid, under a centred heading that names the section", async () => {
    const el = await render(
      <Testimonials
        title="What teams say"
        description="From the people who use it."
        items={items}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-testimonials block-testimonials--grid block-testimonials--align-center",
    );
    const layout = section.querySelector(".block-section__inner > .block-testimonials__layout")!;
    const header = layout.firstElementChild!;
    expect(header.className).toContain("section-header");
    expect(header.className).toContain("center");
    const title = header.querySelector("h2")!;
    expect(title.textContent).toBe("What teams say");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    // A list of cards, three columns for three quotes.
    const list = layout.querySelector(":scope > ul.block-testimonials__list")!;
    expect(list.className).toContain("block-grid--cols-3");
    const cards = [...list.children].map((li) => li.querySelector(":scope > .card")!);
    expect(cards).toHaveLength(3);
    expect(cards.every((card) => card.classList.contains("block-testimonials__card"))).toBe(true);

    // Each a figure: the logo, the rating, the quote, then who said it.
    const [first, second, third] = figures(list);
    expect([...first!.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-testimonial__logo",
      "block-testimonial__rating",
      "block-testimonial__quote",
      "block-testimonial__author",
    ]);
    expect(first!.querySelector("blockquote > p")!.textContent).toBe(
      "We shipped the redesign a month early.",
    );
    const caption = first!.querySelector("figcaption")!;
    expect(caption.textContent).toContain("Rowan Hale");
    expect(caption.textContent).toContain("Design lead, Ottermill");

    // The stars are decoration; the rating is written out.
    const rating = first!.querySelector(".block-testimonial__rating")!;
    const stars = rating.querySelector(".block-testimonial__stars")!;
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.querySelectorAll(".block-testimonial__star")).toHaveLength(5);
    expect(stars.querySelectorAll(".block-testimonial__star--filled")).toHaveLength(4);
    expect(rating.querySelector(".block-testimonial__sr")!.textContent).toBe("Rated 4 out of 5");

    // A quote given as elements keeps them; no rating, no stars.
    expect(second!.querySelectorAll("blockquote > p")).toHaveLength(2);
    expect(second!.querySelector(".block-testimonial__rating")).toBeNull();
    expect(third!.querySelector(".block-testimonial__logo")).toBeNull();
  });

  it("shows a carousel's quotes a slide at a time, large one to a slide or as cards", async () => {
    let el = await render(<Testimonials variant="carousel" title="Reviews" items={items} />);
    let section = el.querySelector("section")!;
    expect(section.classList.contains("block-testimonials--carousel")).toBe(true);
    const carousel = section.querySelector(".block-testimonials__layout > .carousel")!;
    expect(carousel.classList.contains("block-testimonials__carousel")).toBe(true);
    expect(
      carousel.matches('[aria-label="Testimonials"]') ||
        carousel.querySelector('[aria-label="Testimonials"]') !== null,
    ).toBe(true);
    let slides = [...section.querySelectorAll(".block-testimonials__slide")];
    expect(slides).toHaveLength(3);
    expect(slides.every((s) => s.classList.contains("block-testimonials__slide--1"))).toBe(true);
    expect(section.querySelector(".card")).toBeNull();
    expect(figures(section).every((f) => f.classList.contains("block-testimonial--featured"))).toBe(
      true,
    );
    await act(async () => unmount!());
    unmount = undefined;
    host.remove();

    el = await render(
      <Testimonials
        variant="carousel"
        perSlide={2}
        label="Reviews"
        title="Reviews"
        items={items}
      />,
    );
    section = el.querySelector("section")!;
    slides = [...section.querySelectorAll(".block-testimonials__slide")];
    expect(slides.map((s) => s.querySelectorAll(":scope > .card").length)).toEqual([2, 1]);
    expect(slides[0]!.classList.contains("block-testimonials__slide--2")).toBe(true);
    expect(figures(section).some((f) => f.classList.contains("block-testimonial--featured"))).toBe(
      false,
    );
  });

  it("scrolls cards in a marquee whose own button pauses and plays them", async () => {
    const el = await render(<Testimonials variant="marquee" title="Reviews" items={items} />);
    const section = el.querySelector("section")!;
    const marquee = section.querySelector(".block-testimonials__layout > .marquee")!;
    expect(marquee.classList.contains("block-testimonials__marquee")).toBe(true);
    const captions = figures(marquee)
      .slice(0, items.length)
      .map((f) => f.querySelector("figcaption")!.textContent!);
    ["Rowan Hale", "Iris Okafor", "Sam Whitby"].forEach((name, i) =>
      expect(captions[i]).toContain(name),
    );

    // One button, the Marquee's, named for what it holds.
    expect(section.querySelectorAll("button")).toHaveLength(1);
    const button = marquee.querySelector(".marquee__control")!;
    expect(button.getAttribute("aria-label")).toBe("Pause testimonials");
    expect(marquee.hasAttribute("data-paused")).toBe(false);
    await act(async () => (button as HTMLButtonElement).click());
    expect(button.getAttribute("aria-label")).toBe("Play testimonials");
    expect(marquee.hasAttribute("data-paused")).toBe(true);
    await act(async () => (button as HTMLButtonElement).click());
    expect(marquee.hasAttribute("data-paused")).toBe(false);
  });

  it("sets featured quotes large at the start, and takes its labels, name, ref and tone", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Testimonials
        ref={ref}
        variant="featured"
        align="start"
        tone="subtle"
        aria-label="Customers"
        items={items.slice(0, 1)}
        ratingMax={4}
        ratingLabel={(rating, max) => `${rating} of ${max} stars`}
        footer={<a href="/reviews">Read every review</a>}
      />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.classList.contains("block-section--subtle")).toBe(true);
    expect(section.classList.contains("block-testimonials--align-start")).toBe(true);
    expect(section.getAttribute("aria-label")).toBe("Customers");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".section-header")).toBeNull();
    const [figure] = figures(section);
    expect(figure!.parentElement!.className).toBe("block-testimonials__featured");
    expect(figure!.classList.contains("block-testimonial--featured")).toBe(true);
    expect(figure!.querySelector("blockquote")!.className).toContain("text-default-heading-medium");
    expect(figure!.querySelectorAll(".block-testimonial__star")).toHaveLength(4);
    expect(figure!.querySelector(".block-testimonial__sr")!.textContent).toBe("4 of 4 stars");
    expect(section.querySelector(".block-testimonials__footer > a")!.getAttribute("href")).toBe(
      "/reviews",
    );
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["grid", "carousel", "marquee", "featured"] as const) {
      const ui = <Testimonials variant={variant} title="What teams say" items={items} />;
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

describe("ComparisonTable", () => {
  const plans: ComparisonPlan[] = [
    {
      id: "starter",
      name: "Starter",
      description: "For one person",
      action: { label: "Start free", href: "/signup" },
    },
    {
      id: "team",
      name: "Team",
      description: "For a team that shares its work",
      badge: "Most popular",
      highlighted: true,
      action: { label: "Try Team", href: "/signup?plan=team" },
    },
    {
      id: "studio",
      name: "Studio",
      action: { label: "Talk to us", href: "/contact", intent: "tertiary" },
    },
  ];
  const groups: ComparisonGroup[] = [
    {
      id: "basics",
      features: [
        {
          id: "projects",
          label: "Projects",
          values: { starter: "3", team: "Unlimited", studio: "Unlimited" },
        },
        {
          id: "libraries",
          label: "Shared libraries",
          description: "Components every project can use",
          values: { starter: false, team: true, studio: true },
        },
      ],
    },
    {
      id: "collaboration",
      title: "Collaboration",
      features: [
        { id: "comments", label: "Comments", values: { starter: true, team: true, studio: true } },
        { id: "sso", label: "Single sign-on", values: { studio: true } },
      ],
    },
  ];

  const words = (row: Element) =>
    [...row.querySelectorAll("td")].map(
      (td) => td.querySelector(".block-comparison__sr")?.textContent ?? td.textContent,
    );

  it("is a table of plans and features under a heading that names the section", async () => {
    const el = await render(
      <ComparisonTable title="Compare plans" plans={plans} groups={groups} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-comparison block-comparison--align-center",
    );
    const title = section.querySelector(".section-header--lg h2")!;
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    // The table scrolls in a focusable group its caption names: a group, as
    // a region would repeat the section's landmark name.
    const region = section.querySelector(".block-comparison__scroller")!;
    expect(region.getAttribute("role")).toBe("group");
    expect(region.getAttribute("tabindex")).toBe("0");
    const table = region.querySelector<HTMLTableElement>("table.block-comparison__table")!;
    expect(table.caption!.textContent).toBe("Compare plans");
    expect(region.getAttribute("aria-labelledby")).toBe(table.caption!.id);
    expect(region.hasAttribute("aria-label")).toBe(false);
    expect(table.style.getPropertyValue("--block-comparison-plans")).toBe("3");

    // The names alone head the columns; descriptions and buttons have rows of their own.
    const head = table.tHead!;
    expect([...head.rows].map((r) => r.className)).toEqual([
      "block-comparison__names",
      "block-comparison__descriptions",
      "block-comparison__actions",
    ]);
    expect(head.querySelector(".block-comparison__corner")!.getAttribute("rowspan")).toBe("3");
    const columns = [...head.querySelectorAll('th[scope="col"]')];
    expect(
      columns.map((th) => th.querySelector(".block-comparison__plan-name")!.textContent),
    ).toEqual(["Starter", "Team", "Studio"]);
    expect(columns[1]!.querySelector(".tag")!.textContent).toBe("Most popular");
    expect(words(head.rows[1]!)).toEqual(["For one person", "For a team that shares its work", ""]);
    const buttons = [...head.rows[2]!.querySelectorAll("a")];
    expect(buttons.map((b) => b.getAttribute("href"))).toEqual([
      "/signup",
      "/signup?plan=team",
      "/contact",
    ]);
    expect(buttons[0]!.className).toContain("secondary");
    expect(buttons[1]!.className).toContain("primary");
    expect(buttons[2]!.className).toContain("tertiary");

    // A body a group; a titled group heads its rows.
    const bodies = [...table.tBodies];
    expect(bodies).toHaveLength(2);
    expect(bodies[0]!.querySelector('th[scope="rowgroup"]')).toBeNull();
    expect(bodies[1]!.querySelector('th[scope="rowgroup"]')!.textContent).toBe("Collaboration");
    expect(
      [...table.querySelectorAll('th[scope="row"] .block-comparison__feature-label')].map(
        (l) => l.textContent,
      ),
    ).toEqual(["Projects", "Shared libraries", "Comments", "Single sign-on"]);
    expect(
      table.querySelector('th[scope="row"] .block-comparison__feature-description')!.textContent,
    ).toBe("Components every project can use");

    // Checks and dashes are hidden marks with words beside them; text is as given.
    const rows = [...table.querySelectorAll("tbody tr.block-comparison__row")];
    expect(words(rows[0]!)).toEqual(["3", "Unlimited", "Unlimited"]);
    expect(words(rows[1]!)).toEqual(["Not included", "Included", "Included"]);
    // A plan with no value gets a dash.
    expect(words(rows[3]!)).toEqual(["Not included", "Not included", "Included"]);
    const marks = [...rows[1]!.querySelectorAll(".block-comparison__mark")];
    expect(marks.map((m) => m.getAttribute("aria-hidden"))).toEqual(["true", "true", "true"]);
    expect(marks.map((m) => m.className)).toEqual([
      "block-comparison__mark block-comparison__mark--excluded",
      "block-comparison__mark block-comparison__mark--included",
      "block-comparison__mark block-comparison__mark--included",
    ]);

    // The highlighted plan's column is tinted from its name to its last value.
    expect(
      [...table.querySelectorAll("[class*='--highlighted']")].map((c) =>
        [...(c.parentElement as HTMLTableRowElement).cells].indexOf(c as HTMLTableCellElement),
      ),
    ).toEqual([2, 1, 1, 2, 2, 2, 2, 2]);
  });

  it("names its checks and dashes as it is told, and its group by label without a title", async () => {
    const el = await render(
      <ComparisonTable
        aria-label="Plans"
        label="Every plan side by side"
        includedLabel="Yes"
        excludedLabel="No"
        align="start"
        plans={plans.map(({ description: _d, action: _a, ...plan }) => plan)}
        groups={groups}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Plans");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".section-header")).toBeNull();
    expect(section.className).toContain("block-comparison--align-start");
    const region = section.querySelector(".block-comparison__scroller")!;
    expect(region.getAttribute("aria-label")).toBe("Every plan side by side");
    expect(region.hasAttribute("aria-labelledby")).toBe(false);
    const table = region.querySelector("table")!;
    expect(table.caption).toBeNull();
    // No descriptions and no buttons: the names are the whole header.
    expect(table.tHead!.rows).toHaveLength(1);
    expect(table.querySelector(".block-comparison__corner")!.getAttribute("rowspan")).toBe("1");
    expect(words(table.querySelectorAll("tr.block-comparison__row")[1]!)).toEqual([
      "No",
      "Yes",
      "Yes",
    ]);
  });

  it("takes a caption of its own, a footer, tone and a ref", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <ComparisonTable
        ref={ref}
        tone="subtle"
        title="Compare plans"
        caption="What each plan includes"
        plans={plans}
        groups={groups}
        footer={<p>Prices exclude tax.</p>}
      />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.className).toContain("block-section--subtle");
    expect(section.querySelector("caption")!.textContent).toBe("What each plan includes");
    expect(section.querySelector(".block-comparison__footer")!.textContent).toBe(
      "Prices exclude tax.",
    );
    // The footer follows the table.
    expect(
      [...section.querySelector(".block-comparison__layout")!.children].map((c) => c.className),
    ).toEqual([
      "section-header section-header--lg section-header--center",
      "block-comparison__scroller",
      "block-comparison__footer",
    ]);
  });

  it("renders actions through renderLink, chaining both click handlers", async () => {
    const own = vi.fn();
    const onClick = vi.fn();
    const el = await render(
      <ComparisonTable
        title="Compare plans"
        plans={[{ id: "team", name: "Team", action: { label: "Try Team", onClick } }]}
        groups={groups}
        renderLink={(link) => (
          <button type="button" data-label={String(link.label)} onClick={own} />
        )}
      />,
    );
    const button = el.querySelector<HTMLButtonElement>(".block-comparison__action button")!;
    expect(button.dataset.label).toBe("Try Team");
    await act(async () => button.click());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <ComparisonTable title="Compare plans" plans={plans} groups={groups} />;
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

describe("Prose", () => {
  it("wraps rich text in a div, in body-medium unless asked for lg", async () => {
    const el = await render(
      <Prose className="x" data-testid="prose">
        <h2>Growing in winter</h2>
        <p>
          Basil wants <a href="#light">fourteen hours</a> of light.
        </p>
      </Prose>,
    );
    const prose = el.firstElementChild as HTMLElement;
    expect(prose.tagName).toBe("DIV");
    expect(prose.className).toBe("block-prose block-prose--md x");
    expect(prose.dataset.testid).toBe("prose");
    expect([...prose.children].map((child) => child.tagName)).toEqual(["H2", "P"]);

    const lg = await render(<Prose size="lg" />);
    expect(lg.firstElementChild!.className).toBe("block-prose block-prose--lg");
  });

  it("takes a render element, a ref, and HTML from a CMS", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Prose
        ref={ref}
        render={<article className="post" />}
        dangerouslySetInnerHTML={{ __html: "<p>One</p><ul><li>Two</li></ul>" }}
      />,
    );
    const article = el.querySelector("article")!;
    expect(article.className).toBe("block-prose block-prose--md post");
    expect(article.innerHTML).toBe("<p>One</p><ul><li>Two</li></ul>");
    expect(ref.current).toBe(article);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <Prose size="lg" render={<article />}>
        <p>One</p>
        <blockquote>
          <p>Two</p>
        </blockquote>
      </Prose>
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

describe("Footer", () => {
  const columns: FooterColumn[] = [
    {
      title: "Product",
      links: [
        { label: "Features", href: "/features" },
        { label: "Pricing", href: "/pricing", current: true },
      ],
    },
    { title: "Company", links: [{ label: "About", href: "/about" }] },
  ];

  it("renders a footer landmark with the brand beside columns of links under headings", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Footer
        ref={ref}
        brand={<strong>Acme</strong>}
        tagline="Tools for small teams."
        newsletter={<form aria-label="Newsletter" />}
        columns={columns}
        legal="© 2026 Acme"
        legalLinks={[{ label: "Privacy", href: "/privacy" }]}
        social={<a href="/feed" aria-label="Feed" />}
      />,
    );
    const footer = el.querySelector("footer")!;
    expect(ref.current).toBe(footer);
    expect(footer.className).toBe(
      "block-section block-section--default block-section--padding-md block-footer block-footer--columns",
    );
    expect(footer.hasAttribute("aria-labelledby")).toBe(false);
    expect(footer.querySelector(".block-footer__logo")!.textContent).toBe("Acme");
    expect(footer.querySelector(".block-footer__tagline")!.textContent).toBe(
      "Tools for small teams.",
    );
    expect(footer.querySelector(".block-footer__newsletter form")).not.toBeNull();

    const nav = footer.querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Footer");
    expect([...nav.querySelectorAll("h2")].map((h) => h.textContent)).toEqual([
      "Product",
      "Company",
    ]);
    const links = [...nav.querySelectorAll("a")];
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Features", "/features"],
      ["Pricing", "/pricing"],
      ["About", "/about"],
    ]);
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
    expect(links[0]!.className).toContain("btn--link-neutral");
    expect(links[0]!.className).toContain("btn--sm");

    // The legal row: copyright, its links outside the nav, then social.
    const bottom = footer.querySelector(".block-footer__bottom")!;
    expect([...bottom.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-footer__legal",
      "block-footer__list",
      "block-footer__social",
    ]);
    expect(bottom.querySelector(".block-footer__legal-links a")!.textContent).toBe("Privacy");
    expect(bottom.closest("nav")).toBeNull();
  });

  it("lays out one row of links when given links, and names the nav", async () => {
    const el = await render(
      <Footer
        tone="inverse"
        navLabel="Site"
        links={[
          { label: "Docs", href: "/docs" },
          { label: "Blog", href: "/blog" },
        ]}
      />,
    );
    const footer = el.querySelector("footer")!;
    expect(footer.className).toContain("block-footer--simple");
    expect(footer.getAttribute("data-tone")).toBe("inverse");
    expect(footer.querySelector("nav")!.getAttribute("aria-label")).toBe("Site");
    expect(footer.querySelectorAll("ul.block-footer__links a")).toHaveLength(2);
    expect(footer.querySelector("h2")).toBeNull();
    // No brand, no legal row.
    expect(footer.querySelector(".block-footer__brand")).toBeNull();
    expect(footer.querySelector(".block-footer__bottom")).toBeNull();
  });

  it("puts every part on one row for inline, with no rows and no tagline", async () => {
    const el = await render(
      <Footer
        variant="inline"
        brand="Acme"
        tagline="Not shown inline"
        newsletter={<form aria-label="Newsletter" />}
        links={[
          { label: "Privacy", href: "/privacy" },
          { label: "Terms", href: "/terms" },
        ]}
        legal="© 2026 Acme"
        legalLinks={[{ label: "Cookies", href: "/cookies" }]}
        social={<a href="#email">Email us</a>}
      />,
    );
    const footer = el.querySelector("footer")!;
    expect(footer.className).toContain("block-footer--inline");
    const layout = footer.querySelector(".block-footer__layout")!;
    expect([...layout.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-footer__logo",
      "block-footer__nav",
      "block-footer__legal",
      "block-footer__list",
      "block-footer__social",
    ]);
    expect(footer.querySelector("nav")!.getAttribute("aria-label")).toBe("Footer");
    expect(footer.querySelectorAll("nav a")).toHaveLength(2);
    // The legal links sit outside the nav, as in the other variants.
    expect(layout.querySelector(":scope > .block-footer__legal-links a")!.textContent).toBe(
      "Cookies",
    );
    expect(footer.querySelector(".block-footer__top, .block-footer__bottom")).toBeNull();
    expect(footer.querySelector(".block-footer__tagline, form")).toBeNull();
  });

  it("sets the column headings' level and renders links through renderLink", async () => {
    const calls: string[] = [];
    const el = await render(
      <Footer
        headingLevel={3}
        columns={[
          { title: "Help", links: [{ label: "Contact", onClick: () => calls.push("link") }] },
        ]}
        renderLink={() => <button type="button" onClick={() => calls.push("element")} />}
      />,
    );
    expect(el.querySelector("h3")!.textContent).toBe("Help");
    await act(async () => el.querySelector<HTMLButtonElement>("nav button")!.click());
    expect(calls).toEqual(["link", "element"]);
  });

  it("drops the nav when the variant's links are missing, and keeps a legal row alone unruled", async () => {
    const el = await render(
      <Footer variant="columns" links={[{ label: "Docs" }]} legal="© 2026" />,
    );
    const footer = el.querySelector("footer")!;
    expect(footer.querySelector("nav")).toBeNull();
    expect(footer.querySelector(".block-footer__top")).toBeNull();
    expect(footer.querySelector(".block-footer__layout")!.firstElementChild!.className).toBe(
      "block-footer__bottom",
    );
  });

  it("swaps its host element with render", async () => {
    const el = await render(<Footer render={<div className="own" />} legal="© 2026" />);
    expect(el.querySelector("footer")).toBeNull();
    expect(el.firstElementChild!.className).toContain("block-footer");
    expect(el.firstElementChild!.className).toContain("own");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <Footer brand="Acme" columns={columns} legal="© 2026 Acme" />;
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

describe("HeaderNav", () => {
  const items: HeaderNavItem[] = [
    {
      label: "Product",
      columns: 2,
      links: [
        { label: "Reports", href: "/reports", description: "Charts of every metric." },
        { label: "Exports", href: "/exports" },
      ],
    },
    { label: "Pricing", href: "/pricing", current: true },
    { label: "Blog", href: "/blog" },
  ];
  const dialog = () => document.querySelector<HTMLElement>("[role='dialog']");
  // The sheet's machine state. Its `hidden` waits on an exit animation.
  const sheetOpen = () => dialog()?.getAttribute("data-state") === "open";

  it("renders a header with the brand, a nav named Main, the actions and a menu button", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <HeaderNav
        ref={ref}
        brand={<a href="/">Acme</a>}
        items={items}
        actions={<button type="button">Sign in</button>}
      />,
    );
    const header = el.querySelector("header")!;
    expect(ref.current).toBe(header);
    expect(header.className).toBe(
      "block-section block-section--default block-section--padding-none block-header-nav block-header-nav--collapse-md",
    );
    const bar = header.querySelector(".block-header-nav__bar")!;
    expect([...bar.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-header-nav__brand",
      "block-header-nav__menu",
      "block-header-nav__actions",
      "block-header-nav__toggle",
    ]);
    const nav = bar.querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Main");
    // A group is a trigger; a link goes straight to its page.
    expect(nav.querySelector("button.navigation-menu__trigger")!.textContent).toBe("Product");
    const pricing = nav.querySelector<HTMLAnchorElement>("a[href='/pricing']")!;
    expect(pricing.getAttribute("aria-current")).toBe("page");
    expect(pricing.hasAttribute("data-block-link")).toBe(true);
    expect(nav.querySelector("a[href='/blog']")).not.toBeNull();
    // The group's links are in its panel, with their descriptions.
    const panelLink = nav.querySelector<HTMLAnchorElement>(
      "a.navigation-menu__link[href='/reports']",
    )!;
    expect(panelLink.textContent).toBe("ReportsCharts of every metric.");
    expect(panelLink.closest(".navigation-menu__content")!.className).toContain(
      "navigation-menu__content--columns-2",
    );
    // The actions fold with the links.
    expect(bar.querySelector(".block-header-nav__actions")!.className).toContain(
      "block-header-nav__actions--fold",
    );
    // The menu button is named; the sheet is shut.
    expect(bar.querySelector(".block-header-nav__toggle button")!.getAttribute("aria-label")).toBe(
      "Open navigation",
    );
    expect(sheetOpen()).toBe(false);
  });

  it("opens a sheet titled Menu with the links in the bar's order, groups as accordion sections", async () => {
    const changes: boolean[] = [];
    const el = await render(
      <HeaderNav
        brand="Acme"
        items={items}
        actions={<a href="/start">Start</a>}
        onOpenChange={(open) => changes.push(open)}
      />,
    );
    await act(async () =>
      el.querySelector<HTMLButtonElement>(".block-header-nav__toggle button")!.click(),
    );
    expect(changes).toEqual([true]);
    expect(sheetOpen()).toBe(true);
    const sheet = dialog()!;
    expect(sheet.className).toContain("block-header-nav__sheet");
    expect(sheet.querySelector(".dialog__title")!.textContent).toBe("Menu");
    const nav = sheet.querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Main");
    // The group first, as an accordion section, then the two links as rows.
    expect([...nav.children].map((c) => c.className.split(" ")[0])).toEqual([
      "accordion",
      "block-header-nav__sheet-links",
    ]);
    expect(nav.querySelector(".accordion")!.textContent).toContain("Product");
    const rows = [
      ...nav.querySelectorAll<HTMLAnchorElement>(
        ":scope > .block-header-nav__sheet-links > li > a",
      ),
    ];
    expect(rows.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Pricing", "/pricing"],
      ["Blog", "/blog"],
    ]);
    expect(rows[0]!.className).toContain("btn--ghost");
    expect(rows[0]!.getAttribute("aria-current")).toBe("page");
    // The actions follow the links into the sheet, at its foot.
    const foot = sheet.querySelector(".block-header-nav__sheet-actions")!;
    expect(foot.className).toContain("sheet__footer");
    expect(foot.previousElementSibling).toBe(nav);
    expect(foot.querySelector("a")!.getAttribute("href")).toBe("/start");
  });

  it("closes the sheet when a link in it is followed, after the link's own handler", async () => {
    const calls: string[] = [];
    const el = await render(
      <HeaderNav
        items={[{ label: "Docs", href: "#docs", onClick: () => calls.push("link") }]}
        onOpenChange={(open) => calls.push(open ? "open" : "close")}
        defaultOpen
      />,
    );
    expect(el).toBeTruthy();
    await act(async () =>
      dialog()!.querySelector<HTMLAnchorElement>(".block-header-nav__sheet-links a")!.click(),
    );
    expect(calls).toEqual(["link", "close"]);
    expect(sheetOpen()).toBe(false);
  });

  it("closes the sheet on an action that is a link, and not on an accordion trigger", async () => {
    await render(<HeaderNav items={items} actions={<a href="#start">Start</a>} defaultOpen />);
    await act(async () => dialog()!.querySelector<HTMLButtonElement>(".accordion button")!.click());
    expect(sheetOpen()).toBe(true);
    await act(async () =>
      dialog()!.querySelector<HTMLAnchorElement>(".block-header-nav__sheet-actions a")!.click(),
    );
    expect(sheetOpen()).toBe(false);
  });

  it("follows a controlled open state", async () => {
    const changes: boolean[] = [];
    function Controlled() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button type="button" id="outside" onClick={() => setOpen(true)} />
          <HeaderNav
            items={items}
            open={open}
            onOpenChange={(next) => {
              changes.push(next);
              setOpen(next);
            }}
          />
        </>
      );
    }
    const el = await render(<Controlled />);
    expect(sheetOpen()).toBe(false);
    await act(async () => el.querySelector<HTMLButtonElement>("#outside")!.click());
    expect(sheetOpen()).toBe(true);
    // A change from outside isn't reported back.
    expect(changes).toEqual([]);
  });

  it("renders bar links through renderLink, chaining both click handlers", async () => {
    const calls: string[] = [];
    const el = await render(
      <HeaderNav
        items={[{ label: "Store", onClick: () => calls.push("link") }]}
        renderLink={() => <button type="button" onClick={() => calls.push("element")} />}
      />,
    );
    const link = el.querySelector<HTMLButtonElement>(
      ".block-header-nav__menu button[data-block-link]",
    )!;
    expect(link.textContent).toBe("Store");
    await act(async () => link.click());
    expect(calls.sort()).toEqual(["element", "link"]);
  });

  it("sticks, collapses below lg, takes a tone, and has no menu without items", async () => {
    const el = await render(
      <HeaderNav sticky collapseBelow="lg" tone="inverse" brand="Acme" actions="Sign in" />,
    );
    const header = el.querySelector("header")!;
    expect(header.className).toContain("block-header-nav--collapse-lg");
    expect(header.className).toContain("block-header-nav--sticky");
    expect(header.getAttribute("data-tone")).toBe("inverse");
    expect(header.querySelector("nav")).toBeNull();
    expect(header.querySelector(".block-header-nav__toggle")).toBeNull();
    // With nothing to fold into, the actions stay at every width.
    expect(header.querySelector(".block-header-nav__actions")!.className).toBe(
      "block-header-nav__actions",
    );
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = <HeaderNav brand="Acme" items={items} actions="Sign in" />;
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
