// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { PageLoader } from "../../index.js";

// Progress is a zag machine, which finds its parts by escaped id and measures
// them; jsdom has neither CSS nor ResizeObserver.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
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

const classes = (el: Element | null) => [...(el?.children ?? [])].map((c) => c.className);
const indicator = (el: Element) => el.querySelector(".block-page-loader__indicator");

describe("PageLoader", () => {
  it("renders a spinner in a status named Loading", async () => {
    const el = await render(<PageLoader />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--active",
    );
    expect(classes(root)).toEqual(["block-page-loader__indicator"]);
    const status = indicator(root)!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-label")).toBe("Loading");
    expect(status.children).toHaveLength(1);
    const spinner = status.querySelector(":scope > .spinner")!;
    expect(spinner.classList.contains("spinner--xl")).toBe(true);
    // Decorative: the status around it is what is announced.
    expect(spinner.getAttribute("aria-hidden")).toBe("true");
    expect(spinner.hasAttribute("role")).toBe(false);
  });

  it("names the status with its label, and shows it under the spinner when asked", async () => {
    const named = await render(<PageLoader label="Loading posts" />);
    expect(indicator(named)!.getAttribute("aria-label")).toBe("Loading posts");
    expect(named.querySelector(".block-page-loader__label")).toBeNull();

    const shown = await render(<PageLoader label="Loading posts" showLabel />);
    const status = indicator(shown)!;
    // The visible text is the name, so there is no second one to read twice.
    expect(status.hasAttribute("aria-label")).toBe(false);
    expect([...status.children].map((c) => c.tagName)).toEqual(["SPAN", "SPAN"]);
    const label = status.querySelector(".block-page-loader__label")!;
    expect(label.className).toBe("block-page-loader__label text-default-body-medium");
    expect(label.textContent).toBe("Loading posts");
  });

  it("draws a bar as an indeterminate Progress, hidden inside the named status", async () => {
    const el = await render(<PageLoader variant="bar" showLabel />);
    const root = el.firstElementChild!;
    expect(root.className).toBe(
      "block-page-loader block-page-loader--bar block-page-loader--active",
    );
    const status = indicator(root)!;
    // A bar has no room for the label: it stays the accessible name.
    expect(status.getAttribute("aria-label")).toBe("Loading");
    expect(classes(status)).toEqual(["block-page-loader__bar"]);
    const bar = status.querySelector(".block-page-loader__bar")!;
    expect(bar.getAttribute("aria-hidden")).toBe("true");
    const progress = bar.querySelector(":scope > .progress")!;
    expect(progress.classList.contains("progress--sm")).toBe(true);
    expect(progress.querySelector(".progress__indicator")!.getAttribute("data-state")).toBe(
      "indeterminate",
    );
    expect(root.querySelector(".spinner")).toBeNull();
    expect(root.querySelector(".block-page-loader__label")).toBeNull();
  });

  it("renders nothing when not loading", async () => {
    const el = await render(<PageLoader loading={false} />);
    expect(el.innerHTML).toBe("");
  });

  it("covers the window with fill", async () => {
    const el = await render(<PageLoader fill />);
    expect(el.firstElementChild!.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--fill block-page-loader--active",
    );
  });

  it("wraps its children: busy, inert and under the indicator while loading", async () => {
    const el = await render(
      <PageLoader>
        <p data-testid="child">Posts</p>
      </PageLoader>,
    );
    const root = el.firstElementChild!;
    expect(root.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping block-page-loader--active",
    );
    expect(classes(root)).toEqual(["block-page-loader__content", "block-page-loader__indicator"]);
    const content = root.querySelector(".block-page-loader__content")!;
    expect(content.getAttribute("aria-busy")).toBe("true");
    expect(content.hasAttribute("inert")).toBe(true);
    expect(content.querySelector("[data-testid=child]")!.textContent).toBe("Posts");
  });

  it("leaves its children alone, and mounted, when the load ends", async () => {
    let mounts = 0;
    function Child() {
      React.useEffect(() => {
        mounts++;
      }, []);
      return <p>Posts</p>;
    }
    host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    unmount = () => root.unmount();
    const ui = (loading: boolean) => (
      <PageLoader loading={loading}>
        <Child />
      </PageLoader>
    );
    await act(async () => root.render(ui(true)));
    await act(async () => root.render(ui(false)));
    const el = host.firstElementChild!;
    expect(el.className).toBe(
      "block-page-loader block-page-loader--spinner block-page-loader--wrapping",
    );
    expect(classes(el)).toEqual(["block-page-loader__content"]);
    const content = el.querySelector(".block-page-loader__content")!;
    expect(content.hasAttribute("aria-busy")).toBe(false);
    expect(content.hasAttribute("inert")).toBe(false);
    await act(async () => root.render(ui(true)));
    expect(host.querySelector(".block-page-loader__content")!.hasAttribute("inert")).toBe(true);
    // The same child throughout: nothing it holds was thrown away.
    expect(mounts).toBe(1);
  });

  it("forwards its ref, joins a className and renders as another element", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <PageLoader
        ref={ref}
        className="mine"
        render={<main className="theirs" />}
        data-testid="l"
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("MAIN");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.classList.contains("block-page-loader")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("l");
  });

  it("is the same markup in either direction, but for the bar's own", () => {
    const spinner = <PageLoader showLabel>Posts</PageLoader>;
    expect(renderToStaticMarkup(<DirectionProvider dir="rtl">{spinner}</DirectionProvider>)).toBe(
      renderToStaticMarkup(spinner),
    );
    const bar = <PageLoader variant="bar" />;
    const ltr = renderToStaticMarkup(bar);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{bar}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
  });
});

describe("PageLoader delay", () => {
  it("renders its empty wrapper on the server, and its children untouched", () => {
    expect(renderToStaticMarkup(<PageLoader delay={200} />)).toBe(
      '<div class="block-page-loader block-page-loader--spinner"></div>',
    );
    expect(
      renderToStaticMarkup(
        <PageLoader delay={200}>
          <p>Posts</p>
        </PageLoader>,
      ),
    ).toBe(
      '<div class="block-page-loader block-page-loader--spinner block-page-loader--wrapping"><div class="block-page-loader__content"><p>Posts</p></div></div>',
    );
    // With no delay the server shows it.
    expect(renderToStaticMarkup(<PageLoader />)).toContain('role="status"');
  });

  it("shows only once the delay has passed", async () => {
    vi.useFakeTimers();
    const el = await render(
      <PageLoader delay={200}>
        <p>Posts</p>
      </PageLoader>,
    );
    const content = el.querySelector(".block-page-loader__content")!;
    expect(indicator(el)).toBeNull();
    expect(content.hasAttribute("inert")).toBe(false);
    await act(async () => vi.advanceTimersByTime(199));
    expect(indicator(el)).toBeNull();
    await act(async () => vi.advanceTimersByTime(1));
    expect(indicator(el)).not.toBeNull();
    expect(el.firstElementChild!.classList.contains("block-page-loader--active")).toBe(true);
    expect(content.getAttribute("aria-busy")).toBe("true");
    expect(content.hasAttribute("inert")).toBe(true);
  });

  it("never shows for a load that ends inside the delay, and waits afresh for the next", async () => {
    vi.useFakeTimers();
    host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    unmount = () => root.unmount();
    const ui = (loading: boolean, delay = 200) => (
      <PageLoader loading={loading} delay={delay}>
        <p>Posts</p>
      </PageLoader>
    );
    await act(async () => root.render(ui(true)));
    await act(async () => vi.advanceTimersByTime(150));
    await act(async () => root.render(ui(false)));
    await act(async () => vi.advanceTimersByTime(1000));
    expect(indicator(host)).toBeNull();
    expect(vi.getTimerCount()).toBe(0);

    // The next load waits its whole delay again, not what was left of the last.
    await act(async () => root.render(ui(true)));
    await act(async () => vi.advanceTimersByTime(150));
    expect(indicator(host)).toBeNull();
    await act(async () => vi.advanceTimersByTime(50));
    expect(indicator(host)).not.toBeNull();

    // Shown, then over, then loading again: hidden until the delay passes once more.
    await act(async () => root.render(ui(false)));
    expect(indicator(host)).toBeNull();
    await act(async () => root.render(ui(true)));
    expect(indicator(host)).toBeNull();
    await act(async () => vi.advanceTimersByTime(200));
    expect(indicator(host)).not.toBeNull();

    // A new delay starts the wait again.
    await act(async () => root.render(ui(true, 500)));
    expect(indicator(host)).toBeNull();
    await act(async () => vi.advanceTimersByTime(500));
    expect(indicator(host)).not.toBeNull();
  });

  it("clears its timer when it unmounts", async () => {
    vi.useFakeTimers();
    await render(<PageLoader delay={200} />);
    expect(vi.getTimerCount()).toBe(1);
    await act(async () => unmount!());
    unmount = undefined;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("hydrates its server markup without a mismatch, then shows after the delay", async () => {
    for (const variant of ["spinner", "bar"] as const) {
      const shown = await hydrates(
        <PageLoader variant={variant} showLabel>
          <p>Posts</p>
        </PageLoader>,
        variant,
      );
      expect(indicator(shown), variant).not.toBeNull();
      expect(shown.querySelector(".block-page-loader__content")!.hasAttribute("inert")).toBe(true);
      await act(async () => unmount!());
      unmount = undefined;
      shown.remove();
    }

    vi.useFakeTimers();
    const delayed = await hydrates(<PageLoader delay={200} fill />, "delayed");
    expect(indicator(delayed)).toBeNull();
    await act(async () => vi.advanceTimersByTime(200));
    expect(indicator(delayed)).not.toBeNull();
  });
});
