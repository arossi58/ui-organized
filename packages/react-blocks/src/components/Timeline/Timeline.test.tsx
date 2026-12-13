// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Timeline, type TimelineItem } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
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

const Flag = (props: Record<string, unknown>) => <svg data-icon="flag" {...props} />;

const items: TimelineItem[] = [
  {
    date: "Spring 2022",
    dateTime: "2022-04",
    title: "First release",
    description: "Buttons, inputs and a theme.",
    icon: Flag,
  },
  { date: "2023", title: "Dark mode", media: <img src="/dark.png" alt="The app in dark mode" /> },
  { id: "four", date: "March 2024", dateTime: "2024-03-12", title: "Four libraries" },
];

describe("Timeline", () => {
  it("renders an ordered list of dated entries under the heading", async () => {
    const el = await render(
      <Timeline
        eyebrow="History"
        title="How we got here"
        description="Four years, one system."
        items={items}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-timeline block-timeline--vertical block-timeline--align-start",
    );
    const titleSpan = document.getElementById(section.getAttribute("aria-labelledby")!);
    expect(titleSpan?.textContent).toBe("How we got here");
    expect(section.querySelector("h2")?.textContent).toBe("How we got here");

    const list = section.querySelector("ol.block-timeline__list")!;
    expect(list.parentElement!.className).toBe("block-timeline__layout");
    const entries = list.querySelectorAll(":scope > li.block-timeline__entry");
    expect(entries).toHaveLength(3);

    const [first, second, third] = [...entries];
    expect([...first!.children].map((c) => c.className)).toEqual([
      "block-timeline__marker",
      "block-timeline__body",
    ]);
    expect(
      [...first!.querySelector(".block-timeline__body")!.children].map((c) => c.tagName),
    ).toEqual(["TIME", "H3", "P"]);
    const time = first!.querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe("2022-04");
    expect(time.textContent).toBe("Spring 2022");
    expect(first!.querySelector("h3.block-timeline__title")!.textContent).toBe("First release");
    expect(first!.querySelector("p.block-timeline__description")!.textContent).toBe(
      "Buttons, inputs and a theme.",
    );
    // An icon is a decorative FeaturedIcon on the line; without one, a dot.
    const icon = first!.querySelector(".block-timeline__marker > .featured-icon")!;
    expect(icon.classList.contains("featured-icon--sm")).toBe(true);
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(
      second!.querySelector(".block-timeline__marker > span.block-timeline__dot"),
    ).not.toBeNull();

    // A date with no `dateTime` is still a <time>, with no attribute.
    expect(second!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(second!.querySelector("p")).toBeNull();
    expect(second!.querySelector(".block-timeline__media > img")!.getAttribute("alt")).toBe(
      "The app in dark mode",
    );
    expect(third!.querySelector(".block-timeline__media")).toBeNull();
  });

  it("takes the section's own level for entries without a title, and no name", async () => {
    const el = await render(<Timeline aria-label="History" headingLevel={3} items={items} />);
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("History");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".section-header")).toBeNull();
    expect(section.querySelectorAll("h3.block-timeline__title")).toHaveLength(3);
  });

  it("keeps a caller's name over the title's", async () => {
    const el = await render(
      <Timeline aria-label="Milestones" title="How we got here" items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(section.getAttribute("aria-label")).toBe("Milestones");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("alternates a vertical timeline and centres its heading", async () => {
    const el = await render(<Timeline alternate align="center" title="History" items={items} />);
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-timeline--alternate")).toBe(true);
    expect(section.classList.contains("block-timeline--align-center")).toBe(true);
    expect(section.querySelector(".section-header--center")).not.toBeNull();
  });

  it("scrolls a horizontal timeline in a group named by its title", async () => {
    const el = await render(
      <Timeline orientation="horizontal" alternate title="How we got here" items={items} />,
    );
    const section = el.querySelector("section")!;
    expect(section.classList.contains("block-timeline--horizontal")).toBe(true);
    // Alternate is vertical only.
    expect(section.classList.contains("block-timeline--alternate")).toBe(false);
    const scroller = section.querySelector(".block-timeline__layout > .block-timeline__scroller")!;
    expect(scroller.getAttribute("role")).toBe("group");
    expect(scroller.getAttribute("tabindex")).toBe("0");
    expect(scroller.getAttribute("aria-labelledby")).toBe(section.getAttribute("aria-labelledby"));
    expect(scroller.hasAttribute("aria-label")).toBe(false);
    expect(scroller.firstElementChild!.tagName).toBe("OL");
  });

  it("names a horizontal timeline's group by `label` when there is no title", async () => {
    const el = await render(
      <Timeline orientation="horizontal" aria-label="History" items={items} />,
    );
    const scroller = el.querySelector(".block-timeline__scroller")!;
    expect(scroller.getAttribute("aria-label")).toBe("Timeline");
    expect(scroller.hasAttribute("aria-labelledby")).toBe(false);

    const relabelled = await render(
      <Timeline orientation="horizontal" label="Milestones" items={items} />,
    );
    expect(relabelled.querySelector(".block-timeline__scroller")!.getAttribute("aria-label")).toBe(
      "Milestones",
    );
  });

  it("has no scroller when vertical", async () => {
    const el = await render(<Timeline items={items} />);
    expect(el.querySelector(".block-timeline__scroller")).toBeNull();
    expect(el.querySelector(".block-timeline__layout > ol")).not.toBeNull();
  });

  it("hands tone, padding and width to its Section, and renders the render element", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Timeline
        ref={ref}
        tone="inverse"
        padding="lg"
        width="md"
        className="mine"
        render={<div className="theirs" />}
        items={items}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("block-section--padding-lg")).toBe(true);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.querySelector(".block-section__inner")!.classList).toContain("block-container--md");
  });
});

// ── reveal ──────────────────────────────────────────────────────────────────

/** A stand-in IntersectionObserver that remembers what it watches. */
class FakeObserver {
  static last: FakeObserver | undefined;
  readonly watching = new Set<Element>();
  constructor(readonly callback: IntersectionObserverCallback) {
    FakeObserver.last = this;
  }
  observe(target: Element) {
    this.watching.add(target);
  }
  unobserve(target: Element) {
    this.watching.delete(target);
  }
  disconnect() {
    this.watching.clear();
  }
  takeRecords() {
    return [];
  }
  enter(target: Element) {
    this.callback(
      [{ isIntersecting: true, target } as unknown as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

describe("Timeline reveal", () => {
  let reducedMotion = false;
  const tops = new Map<string, number>([
    ["First release", 200],
    ["Dark mode", 1200],
    ["Four libraries", 1800],
  ]);

  beforeEach(() => {
    reducedMotion = false;
    FakeObserver.last = undefined;
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal(
      "matchMedia",
      (query: string) =>
        ({
          matches: query === "(prefers-reduced-motion: reduce)" && reducedMotion,
        }) as MediaQueryList,
    );
    // jsdom lays nothing out: place each entry by its title.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const title = this.querySelector?.(".block-timeline__title")?.textContent ?? "";
      return { top: tops.get(title) ?? 0 } as DOMRect;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const revealed = (el: HTMLElement) =>
    [...el.querySelectorAll("li")].map((li) => li.hasAttribute("data-revealed"));

  it("hides only what is below the fold, after mount, and shows it as it scrolls in", async () => {
    const el = await render(<Timeline reveal title="History" items={items} />);
    const list = el.querySelector("ol")!;
    expect(list.hasAttribute("data-revealing")).toBe(true);
    expect(revealed(el)).toEqual([true, false, false]);

    const second = el.querySelectorAll("li")[1]!;
    await act(async () => FakeObserver.last!.enter(second));
    expect(revealed(el)).toEqual([true, true, false]);
  });

  it("renders every entry shown on the server", () => {
    const html = renderToString(<Timeline reveal title="History" items={items} />);
    expect(html).not.toContain("data-revealing");
    expect(html).not.toContain("data-revealed");
  });

  it("does nothing without `reveal`, or for a reader who prefers reduced motion", async () => {
    const plain = await render(<Timeline title="History" items={items} />);
    expect(plain.querySelector("ol")!.hasAttribute("data-revealing")).toBe(false);
    expect(FakeObserver.last).toBeUndefined();

    reducedMotion = true;
    const calm = await render(<Timeline reveal title="History" items={items} />);
    expect(calm.querySelector("ol")!.hasAttribute("data-revealing")).toBe(false);
    expect(revealed(calm)).toEqual([false, false, false]);
  });

  it("shows every entry again when `reveal` is turned off", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    unmount = () => root.unmount();
    await act(async () => root.render(<Timeline reveal items={items} />));
    expect(host.querySelector("ol")!.hasAttribute("data-revealing")).toBe(true);
    await act(async () => root.render(<Timeline items={items} />));
    expect(host.querySelector("ol")!.hasAttribute("data-revealing")).toBe(false);
  });

  it("watches an entry added later", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    unmount = () => root.unmount();
    await act(async () => root.render(<Timeline reveal items={items.slice(0, 2)} />));
    expect(FakeObserver.last!.watching.size).toBe(1);
    await act(async () => root.render(<Timeline reveal items={items} />));
    expect(FakeObserver.last!.watching.size).toBe(2);
  });

  it("hydrates its server markup without a mismatch, then reveals", async () => {
    for (const orientation of ["vertical", "horizontal"] as const) {
      const ui = (
        <Timeline reveal orientation={orientation} alternate title="History" items={items} />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, orientation).not.toHaveBeenCalled();
      errors.mockRestore();
      expect(host.querySelector("ol")!.hasAttribute("data-revealing")).toBe(true);
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
