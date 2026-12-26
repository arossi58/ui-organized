// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Timer } from "@ui-organized/react";
import { Banner } from "../../index.js";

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

const Megaphone = (props: Record<string, unknown>) => <svg data-icon="megaphone" {...props} />;

describe("Banner", () => {
  it("renders a bar in a region named Announcement, its title bold before the message", async () => {
    const el = await render(<Banner title="New:" message="Version 6 is out." />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-banner block-banner--bar block-banner--tone-default");
    expect(root.getAttribute("role")).toBe("region");
    expect(root.getAttribute("aria-label")).toBe("Announcement");
    expect(root.hasAttribute("data-tone")).toBe(false);

    const panel = root.querySelector(":scope > .block-banner__panel")!;
    const content = panel.querySelector(":scope > .block-banner__content")!;
    expect([...content.children].map((c) => c.className)).toEqual(["block-banner__text"]);
    const message = content.querySelector(".block-banner__text > p.block-banner__message")!;
    expect(message.className).toBe("block-banner__message text-default-body-medium");
    expect(message.querySelector("strong.block-banner__title")!.textContent).toBe("New:");
    expect(message.textContent).toBe("New: Version 6 is out.");
    // Nothing optional is drawn without being asked for.
    expect(root.querySelector(".block-banner__icon")).toBeNull();
    expect(root.querySelector(".block-banner__countdown")).toBeNull();
    expect(root.querySelector(".block-banner__action")).toBeNull();
    expect(root.querySelector("button")).toBeNull();
  });

  it("lets aria-label, aria-labelledby or regionLabel name the region", async () => {
    const labelled = await render(<Banner aria-label="Sale" message="Half off." />);
    expect(labelled.firstElementChild!.getAttribute("aria-label")).toBe("Sale");

    const byId = await render(<Banner aria-labelledby="promo" message="Half off." />);
    const root = byId.firstElementChild!;
    expect(root.getAttribute("aria-labelledby")).toBe("promo");
    expect(root.hasAttribute("aria-label")).toBe(false);

    const relabelled = await render(<Banner regionLabel="Notice" message="Half off." />);
    expect(relabelled.firstElementChild!.getAttribute("aria-label")).toBe("Notice");
  });

  it("draws an icon and a link after the message", async () => {
    const el = await render(
      <Banner
        icon={Megaphone}
        message="Version 6 is out."
        action={{ label: "Read the notes", href: "/notes" }}
      />,
    );
    const content = el.querySelector(".block-banner__content")!;
    expect([...content.children].map((c) => c.className)).toEqual([
      "block-banner__text",
      "block-banner__action",
    ]);
    // In a strip, the icon opens the sentence, so it never parts from its first line.
    const message = content.querySelector(".block-banner__text > p.block-banner__message")!;
    expect(message.firstElementChild!.className).toBe("block-banner__icon");
    expect(
      message.querySelector(".block-banner__icon > .icon > svg[data-icon=megaphone]"),
    ).not.toBeNull();
    expect(content.querySelector(".block-banner__icon .featured-icon")).toBeNull();
    const link = content.querySelector(".block-banner__action > a")!;
    expect(link.getAttribute("href")).toBe("/notes");
    expect(link.classList.contains("btn--link")).toBe(true);
    expect(link.classList.contains("btn--sm")).toBe(true);
    expect(link.textContent).toBe("Read the notes");
  });

  it("renders the action through renderLink", async () => {
    const el = await render(
      <Banner
        message="Version 6 is out."
        action={{ label: "Read the notes", href: "/notes" }}
        renderLink={(link) => <button type="button" data-to={link.href} />}
      />,
    );
    const link = el.querySelector(".block-banner__action > button")!;
    expect(link.getAttribute("data-to")).toBe("/notes");
    expect(link.textContent).toBe("Read the notes");
  });

  it("sets a card's title as a heading over the message, in a column the card's width", async () => {
    const el = await render(
      <Banner
        variant="card"
        width="md"
        headingLevel={3}
        icon={Megaphone}
        title="Version 6 is out"
        message="Four libraries, one system."
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.className).toBe(
      "block-banner block-banner--card block-banner--tone-default block-container block-container--md",
    );
    const text = root.querySelector(".block-banner__text")!;
    expect([...text.children].map((c) => c.tagName)).toEqual(["H3", "P"]);
    expect(text.querySelector("h3")!.className).toBe(
      "block-banner__title text-strong-heading-small",
    );
    const content = root.querySelector(".block-banner__content")!;
    expect(content.firstElementChild!.className).toBe("block-banner__icon");
    const icon = content.querySelector(":scope > .block-banner__icon > .featured-icon")!;
    expect(icon.classList.contains("featured-icon--md")).toBe(true);
    expect(icon.getAttribute("aria-hidden")).toBe("true");
  });

  it("defaults a card to lg and its title to h2", async () => {
    const el = await render(<Banner variant="card" title="Hello" message="World." />);
    const root = el.firstElementChild!;
    expect(root.classList.contains("block-container--lg")).toBe(true);
    expect(root.querySelector("h2.block-banner__title")).not.toBeNull();
  });

  it("never takes a width or a heading outside a card", async () => {
    const el = await render(<Banner variant="floating" width="sm" title="New" message="Hi." />);
    const root = el.firstElementChild!;
    expect(root.className).toBe("block-banner block-banner--floating block-banner--tone-default");
    expect(root.querySelector("h2")).toBeNull();
  });

  it("names its tone, inverting the colour scheme for inverse but not brand", async () => {
    const inverse = await render(<Banner tone="inverse" message="Hi." />);
    const inverseRoot = inverse.firstElementChild!;
    expect(inverseRoot.classList.contains("block-banner--tone-inverse")).toBe(true);
    expect(inverseRoot.getAttribute("data-tone")).toBe("inverse");

    const brand = await render(<Banner tone="brand" message="Hi." />);
    const brandRoot = brand.firstElementChild!;
    expect(brandRoot.classList.contains("block-banner--tone-brand")).toBe(true);
    expect(brandRoot.hasAttribute("data-tone")).toBe(false);
  });

  it("hides itself when dismissed and tells the caller", async () => {
    const onDismiss = vi.fn();
    const el = await render(
      <Banner dismissible onDismiss={onDismiss} message="Version 6 is out." />,
    );
    const root = el.firstElementChild!;
    expect(root.classList.contains("block-banner--dismissible")).toBe(true);
    const dismiss = root.querySelector<HTMLButtonElement>(
      ".block-banner__panel > button.block-banner__dismiss",
    )!;
    expect(dismiss.getAttribute("aria-label")).toBe("Dismiss");
    expect(dismiss.getAttribute("type")).toBe("button");
    expect(dismiss.classList.contains("btn--ghost")).toBe(true);
    expect(dismiss.classList.contains("btn--sm")).toBe(true);
    expect(dismiss.classList.contains("btn--icon-only")).toBe(true);

    await act(async () => dismiss.click());
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(el.childElementCount).toBe(0);
  });

  it("names the dismiss button by dismissLabel", async () => {
    const el = await render(<Banner dismissible dismissLabel="Close" message="Hi." />);
    expect(el.querySelector(".block-banner__dismiss")!.getAttribute("aria-label")).toBe("Close");
  });

  it("renders the render element, forwarding its ref and class", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Banner ref={ref} className="mine" render={<aside className="theirs" />} message="Hi." />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("ASIDE");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.getAttribute("role")).toBe("region");
  });
});

describe("Banner countdown", () => {
  const now = Date.UTC(2026, 11, 12, 12, 0, 0);
  const inADay = now + 26 * 60 * 60 * 1000 + 5 * 60 * 1000 + 9 * 1000;

  it("holds the countdown's place on the server with a Timer at zero, hidden", () => {
    const html = renderToString(<Banner message="Sale ends soon." countdown={{ to: inADay }} />);
    host = document.createElement("div");
    host.innerHTML = html;
    const countdown = host.querySelector(".block-banner__content > .block-banner__countdown")!;
    const placeholder = countdown.querySelector(":scope > span.block-banner__placeholder")!;
    expect(placeholder.getAttribute("aria-hidden")).toBe("true");
    const timer = placeholder.querySelector(":scope > .timer.timer--sm")!;
    const values = [...timer.querySelectorAll(".timer__value")].map((v) => v.textContent);
    expect(values).toEqual(["00", "00", "00", "00"]);
    expect(countdown.querySelectorAll(".timer")).toHaveLength(1);
  });

  it("holds a place the size of the parts it will show", () => {
    const html = renderToString(
      <Banner
        variant="card"
        message="Sale"
        countdown={{ to: inADay, parts: ["hours", "minutes"] }}
      />,
    );
    host = document.createElement("div");
    host.innerHTML = html;
    const timer = host.querySelector(".block-banner__placeholder > .timer")!;
    expect(timer.classList.contains("timer--md")).toBe(true);
    expect(timer.querySelectorAll(".timer__value")).toHaveLength(2);
  });

  it("starts a Timer from the time left once mounted", async () => {
    vi.spyOn(Date, "now").mockReturnValue(now);
    const el = await render(<Banner message="Sale ends soon." countdown={{ to: inADay }} />);
    const countdown = el.querySelector(".block-banner__countdown")!;
    expect(countdown.querySelector(".block-banner__placeholder")).toBeNull();
    expect(countdown.querySelectorAll(".timer")).toHaveLength(1);
    const timer = countdown.querySelector(":scope > .timer")!;
    expect(timer.classList.contains("timer--sm")).toBe(true);
    expect(timer.querySelector("[role=timer]")).not.toBeNull();
    const values = [...timer.querySelectorAll(".timer__value")].map((v) => v.textContent);
    expect(values).toEqual(["01", "02", "05", "09"]);
  });

  it("shows only the parts asked for, at the medium size in a card", async () => {
    vi.spyOn(Date, "now").mockReturnValue(now);
    const el = await render(
      <Banner
        variant="card"
        message="Sale ends soon."
        countdown={{ to: new Date(now + 3_600_000).toISOString(), parts: ["minutes", "seconds"] }}
      />,
    );
    const timer = el.querySelector(".block-banner__countdown > .timer")!;
    expect(timer.classList.contains("timer--md")).toBe(true);
    expect(timer.querySelectorAll(".timer__value")).toHaveLength(2);
  });

  it("calls onCountdownComplete once, and draws nothing, when the end has passed", async () => {
    vi.spyOn(Date, "now").mockReturnValue(now);
    const onCountdownComplete = vi.fn();
    const el = await render(
      <Banner
        message="Sale ends soon."
        countdown={{ to: now - 1000 }}
        onCountdownComplete={onCountdownComplete}
      />,
    );
    expect(el.querySelector(".block-banner__countdown")).toBeNull();
    expect(onCountdownComplete).toHaveBeenCalledTimes(1);
    expect(el.querySelector(".block-banner__message")!.textContent).toBe("Sale ends soon.");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["bar", "floating", "card"] as const) {
      const ui = (
        <Banner
          variant={variant}
          tone="brand"
          icon={Megaphone}
          title="Sale"
          message="Ends soon."
          action={{ label: "Shop", href: "/shop" }}
          dismissible
          countdown={{ to: Date.now() + 86_400_000 }}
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
      expect(errors, variant).not.toHaveBeenCalled();
      errors.mockRestore();
      // Hydrated, the placeholder gives way to the running Timer.
      expect(host.querySelector(".block-banner__placeholder"), variant).toBeNull();
      expect(host.querySelector(".block-banner__countdown > .timer"), variant).not.toBeNull();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});

describe("Banner countdown's clock", () => {
  const T0 = Date.UTC(2030, 0, 1);

  /** A banner whose countdown can be given a new end, with each completion's time. */
  async function mount(to: number) {
    const completed: number[] = [];
    const ui = (end: number) => (
      <Banner
        message="Ends in"
        countdown={{ to: end }}
        onCountdownComplete={() => completed.push(Date.now())}
      />
    );
    host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    unmount = () => root.unmount();
    await act(async () => root.render(ui(to)));
    return {
      completed,
      seconds: () => host.querySelector('[data-type="seconds"]')?.textContent ?? null,
      setTo: (end: number) => act(async () => root.render(ui(end))),
      advance: (ms: number) => act(async () => void vi.advanceTimersByTime(ms)),
    };
  }

  it("completes at its end, not a second after, and draws nothing then", async () => {
    vi.useFakeTimers({ now: T0 });
    const banner = await mount(T0 + 3000);
    expect(banner.seconds()).toBe("03");
    await banner.advance(2999);
    expect(banner.seconds()).toBe("01");
    expect(banner.completed).toEqual([]);
    await banner.advance(1);
    expect(banner.completed).toEqual([T0 + 3000]);
    expect(host.querySelector(".block-banner__countdown")).toBeNull();
    await banner.advance(5000);
    expect(banner.completed).toHaveLength(1);
  });

  it("runs at one second a second when given a later end after it ended, twice", async () => {
    vi.useFakeTimers({ now: T0 });
    const banner = await mount(T0 + 2000);
    await banner.advance(2000);
    expect(banner.completed).toHaveLength(1);
    for (const extension of [5, 7]) {
      const from = Date.now();
      await banner.setTo(from + extension * 1000);
      const shown = [banner.seconds()];
      for (let i = 1; i < extension; i++) {
        await banner.advance(1000);
        shown.push(banner.seconds());
      }
      expect(shown).toEqual(
        Array.from({ length: extension }, (_, i) => String(extension - i).padStart(2, "0")),
      );
      expect(vi.getTimerCount()).toBe(1);
      await banner.advance(1000);
      expect(banner.completed.at(-1)).toBe(from + extension * 1000);
    }
    expect(banner.completed).toHaveLength(3);
  });

  it("reads the date again when the page is shown, as after a sleep", async () => {
    vi.useFakeTimers({ now: T0 });
    await mount(T0 + 10 * 60_000);
    const minutes = () => host.querySelector('[data-type="minutes"]')!.textContent;
    expect(minutes()).toBe("10");
    vi.setSystemTime(T0 + 3 * 60_000);
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
    expect(minutes()).toBe("07");
  });

  it("stops its clock when unmounted", async () => {
    vi.useFakeTimers({ now: T0 });
    await mount(T0 + 60_000);
    expect(vi.getTimerCount()).toBe(1);
    await act(async () => unmount!());
    unmount = undefined;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("draws the library Timer's markup, at zero before mount", () => {
    const cases = [
      { variant: "bar", size: "sm", parts: undefined },
      { variant: "card", size: "md", parts: ["hours", "minutes"] },
    ] as const;
    for (const { variant, size, parts } of cases) {
      host = document.createElement("div");
      host.innerHTML = renderToString(
        <Banner
          variant={variant}
          message="Ends in"
          countdown={{ to: Date.now() + 86_400_000, parts: parts && [...parts] }}
        />,
      );
      const placeholder = host.querySelector(".block-banner__placeholder")!;
      const timer = renderToStaticMarkup(
        <Timer
          parts={[...(parts ?? (["days", "hours", "minutes", "seconds"] as const))]}
          size={size}
        />,
      );
      // The same but for zag's ids, which named its machine's elements.
      expect(placeholder.innerHTML, variant).toBe(timer.replace(/ id="[^"]*"/g, ""));
    }
  });
});
