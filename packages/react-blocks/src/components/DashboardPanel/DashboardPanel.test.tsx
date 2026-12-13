// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { DashboardPanel, type DashboardPanelRange, type DashboardPanelStat } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The range is a zag machine (a segment group or a select), which finds its
// parts by escaped id and measures them; jsdom has neither CSS.escape nor
// ResizeObserver.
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
  vi.restoreAllMocks();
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

/** Hydrate the server markup of `ui`, and fail on any console error. */
async function hydrates(ui: React.ReactElement, note: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  el.innerHTML = renderToString(ui);
  document.body.appendChild(el);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(el, ui);
  });
  expect(errors, note).not.toHaveBeenCalled();
  errors.mockRestore();
  host = el;
  unmount = () => root!.unmount();
  return el;
}

const classes = (el: Element) => [...el.children].map((c) => c.className.split(" ").pop());

const range: DashboardPanelRange = {
  label: "Period",
  options: [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "12m", label: "12 months" },
  ],
};

const stats: DashboardPanelStat[] = [
  { label: "Revenue", value: "$48,200", change: "+12%", trend: "up" },
  { label: "Refunds", value: "$1,140", change: "+3%", trend: "up", sentiment: "negative" },
  { label: "Orders", value: "1,284", change: "0%", trend: "flat" },
  { label: "Visits", value: "9,120" },
];

const radios = (el: Element) => [...el.querySelectorAll<HTMLInputElement>("input[type='radio']")];
/** The chosen segment, as the control marks it: a controlled one's own input can lag in jsdom. */
const checked = (el: Element) =>
  el
    .querySelector(".segmented__item[data-state='checked']")
    ?.querySelector<HTMLInputElement>("input[type='radio']")?.value;

/** Choose a segment as a click does. */
async function pick(el: Element, value: string) {
  const input = radios(el).find((entry) => entry.value === value);
  if (!input) throw new Error(`no segment "${value}"`);
  await act(async () => input.click());
}

const everything = (
  <DashboardPanel
    title="Revenue"
    description="Compared with the period before."
    range={range}
    stats={stats}
    actions={<button type="button">Export</button>}
    footer={<a href="#reports">View all reports</a>}
  >
    <div data-testid="chart" />
  </DashboardPanel>
);

describe("DashboardPanel", () => {
  it("is a section named by its title, holding a card, with nothing it wasn't given", async () => {
    const { el } = await render(
      <DashboardPanel title="Revenue">
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    const section = el.firstElementChild!;
    expect(section.tagName).toBe("SECTION");
    expect(section.className).toBe(
      "block-dashboard-panel block-dashboard-panel--ready block-dashboard-panel--padding-md",
    );
    const card = section.firstElementChild!;
    expect(section.children).toHaveLength(1);
    expect(card.className).toBe(
      "card card--default card--padding-none block-dashboard-panel__card",
    );
    expect(classes(card)).toEqual(["block-dashboard-panel__header", "block-dashboard-panel__body"]);
    expect(classes(card.firstElementChild!)).toEqual(["block-dashboard-panel__heading"]);

    const title = card.querySelector(".block-dashboard-panel__title")!;
    expect(title.tagName).toBe("H3");
    expect(title.textContent).toBe("Revenue");
    expect(section.getAttribute("aria-labelledby")).toBe(title.id);
    expect(card.querySelector(".block-dashboard-panel__description")).toBeNull();

    const body = card.querySelector(".block-dashboard-panel__body")!;
    expect(body.hasAttribute("aria-busy")).toBe(false);
    expect(body.querySelector("[data-testid='chart']")).not.toBeNull();
  });

  it("draws its header, stats, body and footer in that order", async () => {
    const { el } = await render(everything);
    const card = el.querySelector(".block-dashboard-panel__card")!;
    expect(classes(card)).toEqual([
      "block-dashboard-panel__header",
      "block-dashboard-panel__stats",
      "block-dashboard-panel__body",
      "block-dashboard-panel__footer",
    ]);
    expect(classes(card.querySelector(".block-dashboard-panel__header")!)).toEqual([
      "block-dashboard-panel__heading",
      "block-dashboard-panel__controls",
    ]);
    expect(classes(card.querySelector(".block-dashboard-panel__controls")!)).toEqual([
      "block-dashboard-panel__range",
      "block-dashboard-panel__actions",
    ]);
    expect(card.querySelector(".block-dashboard-panel__description")!.textContent).toBe(
      "Compared with the period before.",
    );
    expect(card.querySelector(".block-dashboard-panel__actions button")!.textContent).toBe(
      "Export",
    );
    expect(card.querySelector(".block-dashboard-panel__footer a")!.textContent).toBe(
      "View all reports",
    );
  });

  it("takes a heading level, and a name of its own in place of the title's", async () => {
    const { el } = await render(
      <DashboardPanel title="Revenue" headingLevel={2} aria-label="Revenue this week" />,
    );
    expect(el.querySelector(".block-dashboard-panel__title")!.tagName).toBe("H2");
    const section = el.firstElementChild!;
    expect(section.getAttribute("aria-label")).toBe("Revenue this week");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("draws each stat as a plain Stat, its change coloured by sentiment and said in a hidden word", async () => {
    const { el } = await render(everything);
    const items = [...el.querySelectorAll("ul.block-dashboard-panel__stats > li")];
    expect(items).toHaveLength(4);
    for (const item of items) {
      expect(item.className).toBe("block-dashboard-panel__stat");
      expect(item.firstElementChild!.className).toContain("stat stat--plain stat--sm");
    }
    const [revenue, refunds, orders, visits] = items as [Element, Element, Element, Element];
    expect(revenue.querySelector(".stat__label")!.textContent).toBe("Revenue");
    expect(revenue.querySelector(".stat__value")!.textContent).toBe("$48,200");
    expect(revenue.querySelector(".stat__delta")!.className).toContain("tag--success");
    expect(revenue.querySelector(".stat__sr")!.textContent).toBe("Up, ");
    expect(revenue.querySelector(".stat__delta")!.textContent).toBe("Up, +12%");
    // Up, and bad news: the colour follows the sentiment, the word the direction.
    expect(refunds.querySelector(".stat__delta")!.className).toContain("tag--error");
    expect(refunds.querySelector(".stat__sr")!.textContent).toBe("Up, ");
    expect(orders.querySelector(".stat__delta")!.className).toContain("tag--neutral");
    expect(orders.querySelector(".stat__sr")!.textContent).toBe("No change, ");
    // No change given: no tag at all.
    expect(visits.querySelector(".stat__delta")).toBeNull();
  });

  it("reads a change in the caller's words", async () => {
    const { el } = await render(
      <DashboardPanel
        title="Revenue"
        stats={[
          { label: "Revenue", value: "1", change: "+1%", trend: "up" },
          { label: "Costs", value: "2", change: "-1%", trend: "down" },
        ]}
        changeLabels={{ up: "Hausse" }}
      />,
    );
    expect([...el.querySelectorAll(".stat__sr")].map((sr) => sr.textContent)).toEqual([
      "Hausse, ",
      "Down, ",
    ]);
    expect(el.querySelectorAll(".stat__delta")[1]!.className).toContain("tag--error");
  });

  it("draws the range as a named segmented control, the first option chosen", async () => {
    const { el } = await render(everything);
    const group = el.querySelector(".block-dashboard-panel__range > .segmented")!;
    expect(group.className).toContain("segmented--sm");
    expect(group.getAttribute("aria-label")).toBe("Period");
    expect(group.getAttribute("role")).toBe("radiogroup");
    expect(radios(el).map((input) => input.value)).toEqual(["7d", "30d", "12m"]);
    expect([...group.querySelectorAll(".segmented__item-text")].map((t) => t.textContent)).toEqual([
      "7 days",
      "30 days",
      "12 months",
    ]);
    expect(checked(el)).toBe("7d");
  });

  it("draws no control for a range with nothing to choose from", async () => {
    const { el } = await render(
      <DashboardPanel title="Revenue" range={{ label: "Period", options: [] }} />,
    );
    expect(el.querySelector(".block-dashboard-panel__controls")).toBeNull();
    expect(el.querySelector(".block-dashboard-panel__range")).toBeNull();
  });

  it("holds the chosen range itself, and reports each change once", async () => {
    const onRangeChange = vi.fn();
    const { el } = await render(
      <DashboardPanel
        title="Revenue"
        range={range}
        defaultRangeValue="30d"
        onRangeChange={onRangeChange}
      />,
    );
    expect(checked(el)).toBe("30d");
    await pick(el, "12m");
    expect(checked(el)).toBe("12m");
    expect(onRangeChange.mock.calls).toEqual([["12m"]]);
    // Picking what is already chosen reports nothing.
    await pick(el, "12m");
    expect(onRangeChange).toHaveBeenCalledTimes(1);
  });

  it("follows the page's range when it holds it, and falls back to the first for one it lacks", async () => {
    const onRangeChange = vi.fn();
    const { el, rerender } = await render(
      <DashboardPanel
        title="Revenue"
        range={range}
        rangeValue="30d"
        onRangeChange={onRangeChange}
      />,
    );
    expect(checked(el)).toBe("30d");
    await pick(el, "7d");
    expect(onRangeChange.mock.calls).toEqual([["7d"]]);
    // Controlled: it stays where the page holds it until the page moves it.
    expect(checked(el)).toBe("30d");
    await rerender(
      <DashboardPanel
        title="Revenue"
        range={range}
        rangeValue="7d"
        onRangeChange={onRangeChange}
      />,
    );
    expect(checked(el)).toBe("7d");
    await rerender(<DashboardPanel title="Revenue" range={range} rangeValue="1y" />);
    expect(checked(el)).toBe("7d");
  });

  it("folds the range into a ghost select named by its label", async () => {
    const { el } = await render(
      <DashboardPanel
        title="Revenue"
        range={range}
        rangeControl="select"
        defaultRangeValue="30d"
      />,
    );
    const holder = el.querySelector(".block-dashboard-panel__range")!;
    expect(holder.querySelector(".segmented")).toBeNull();
    const trigger = holder.querySelector("[data-scope='select'][data-part='trigger']")!;
    expect(trigger.textContent).toContain("30 days");
    expect(holder.querySelector("[data-scope='select'][data-part='label']")!.textContent).toBe(
      "Period",
    );
    const native = holder.querySelector("select")!;
    expect(native.value).toBe("30d");
  });

  it("marks the body busy while loading, with a skeleton in place of the children", async () => {
    const { el, rerender } = await render(
      <DashboardPanel title="Revenue" state="loading">
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    const section = el.firstElementChild!;
    expect(section.className).toContain("block-dashboard-panel--loading");
    const body = el.querySelector(".block-dashboard-panel__body")!;
    expect(body.getAttribute("aria-busy")).toBe("true");
    expect(body.querySelector("[data-testid='chart']")).toBeNull();
    const skeleton = body.firstElementChild as HTMLElement;
    expect(body.children).toHaveLength(1);
    expect(skeleton.className).toContain("skeleton skeleton--rounded");
    expect(skeleton.getAttribute("aria-hidden")).toBe("true");
    expect(skeleton.style.height).toBe("15rem");

    await rerender(
      <DashboardPanel title="Revenue" state="loading" skeletonHeight={120}>
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    expect((body.firstElementChild as HTMLElement).style.height).toBe("120px");

    await rerender(
      <DashboardPanel title="Revenue" state="loading" loading={<p data-testid="own">Loading</p>}>
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    expect(body.querySelector(".skeleton")).toBeNull();
    expect(body.querySelector("[data-testid='own']")).not.toBeNull();
    expect(body.getAttribute("aria-busy")).toBe("true");
  });

  it("draws the empty and error slots in place of the children, and nothing without one", async () => {
    const slots = {
      empty: <p data-testid="empty">Nothing yet</p>,
      error: <p data-testid="error">Failed</p>,
      loading: <p data-testid="loading">Loading</p>,
    };
    const { el, rerender } = await render(
      <DashboardPanel title="Revenue" state="empty" {...slots}>
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    const body = el.querySelector(".block-dashboard-panel__body")!;
    const shown = () => [...body.children].map((c) => c.getAttribute("data-testid"));
    expect(shown()).toEqual(["empty"]);
    expect(el.firstElementChild!.className).toContain("block-dashboard-panel--empty");
    expect(body.hasAttribute("aria-busy")).toBe(false);

    await rerender(
      <DashboardPanel title="Revenue" state="error" {...slots}>
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    expect(shown()).toEqual(["error"]);
    expect(el.firstElementChild!.className).toContain("block-dashboard-panel--error");

    await rerender(
      <DashboardPanel title="Revenue" state="ready" {...slots}>
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    expect(shown()).toEqual(["chart"]);

    await rerender(
      <DashboardPanel title="Revenue" state="empty">
        <div data-testid="chart" />
      </DashboardPanel>,
    );
    expect(shown()).toEqual([]);
  });

  it("drops the body's padding for a table that runs to the card's edges", async () => {
    const { el } = await render(<DashboardPanel title="Top products" padding="none" />);
    expect(el.firstElementChild!.className).toBe(
      "block-dashboard-panel block-dashboard-panel--ready block-dashboard-panel--padding-none",
    );
  });

  it("forwards its ref, takes render, and keeps the caller's class and attributes", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <DashboardPanel
        ref={ref}
        render={<article />}
        className="theirs"
        data-testid="panel"
        title="Revenue"
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("ARTICLE");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.classList.contains("block-dashboard-panel")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("panel");
    expect(root.firstElementChild!.className).toContain("block-dashboard-panel__card");
  });

  it("is the same markup in either direction, but for the range control's own dir", () => {
    const plain = (
      <DashboardPanel title="Revenue" stats={stats} footer={<p>Foot</p>}>
        <div />
      </DashboardPanel>
    );
    const ltr = renderToStaticMarkup(plain);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{plain}</DirectionProvider>);
    expect(rtl).toBe(ltr);
    expect(ltr).not.toContain("dir=");
    // The range is a library control, which carries the page's direction itself.
    const ranged = renderToStaticMarkup(
      <DirectionProvider dir="rtl">
        <DashboardPanel title="Revenue" range={range} />
      </DirectionProvider>,
    );
    expect(ranged).toContain('dir="rtl"');
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const rangeControl of ["segmented", "select"] as const) {
      for (const state of ["ready", "loading", "empty", "error"] as const) {
        const el = await hydrates(
          <DashboardPanel
            title="Revenue"
            description="Compared with the period before."
            range={range}
            rangeControl={rangeControl}
            stats={stats}
            state={state}
            empty={<p>Nothing yet</p>}
            error={<p>Failed</p>}
            actions={<button type="button">Export</button>}
            footer={<a href="#reports">View all reports</a>}
          >
            <div data-testid="chart" />
          </DashboardPanel>,
          `${rangeControl} ${state}`,
        );
        expect(el.querySelectorAll("[data-testid='chart']")).toHaveLength(
          state === "ready" ? 1 : 0,
        );
        await act(async () => unmount!());
        unmount = undefined;
        el.remove();
      }
    }
  });
});
