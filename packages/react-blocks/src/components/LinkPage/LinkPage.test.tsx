// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { LinkPage, type LinkPageItem, type LinkPageSocial } from "../../index.js";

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

const Globe = (props: Record<string, unknown>) => <svg data-icon="globe" {...props} />;
const At = (props: Record<string, unknown>) => <svg data-icon="at" {...props} />;

const links: LinkPageItem[] = [
  { label: "Read the docs", href: "/docs", featured: true },
  {
    label: "Theme Builder",
    href: "/builder",
    description: "Pick a colour, export a theme",
    icon: Globe,
  },
  { id: "source", label: "Source", href: "/source" },
];

const socials: LinkPageSocial[] = [
  { label: "Mastodon", href: "/mastodon", icon: At },
  { label: "Newsletter", href: "/news" },
];

const classes = (el: Element | null) => [...(el?.children ?? [])].map((c) => c.className);

describe("LinkPage", () => {
  it("renders a div on the page's surface, filling the window, the name as its h1", async () => {
    const el = await render(<LinkPage name="Vinny Rossi" links={links} />);
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe(
      "block-link-page block-link-page--tone-default block-link-page--fill",
    );
    expect(root.hasAttribute("data-tone")).toBe(false);
    const inner = root.querySelector(":scope > .block-link-page__inner")!;
    expect(classes(inner)).toEqual(["block-link-page__header", "block-link-page__nav"]);
    const header = inner.querySelector(":scope > header")!;
    expect([...header.children].map((c) => c.tagName)).toEqual(["DIV", "H1"]);
    const heading = header.querySelector("h1")!;
    expect(heading.className).toBe("block-link-page__name text-strong-heading-medium");
    expect(heading.textContent).toBe("Vinny Rossi");
  });

  it("draws the avatar from the name's initials, or the picture, hidden beside the name", async () => {
    const el = await render(<LinkPage name="Vinny Rossi" links={links} />);
    const avatar = el.querySelector(".block-link-page__header > .avatar")!;
    expect(avatar.classList.contains("block-link-page__avatar")).toBe(true);
    expect(avatar.classList.contains("avatar--xl")).toBe(true);
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.textContent).toBe("VR");
    expect(avatar.querySelector("img")).toBeNull();

    const pictured = await render(
      <LinkPage name="Vinny Rossi" avatar="/vinny.png" links={links} />,
    );
    expect(JSON.stringify(pictured.querySelector(".avatar")!.innerHTML)).toContain("/vinny.png");
  });

  it("sets the description under the name", async () => {
    const el = await render(
      <LinkPage name="Vinny" description="Notes on engines." links={links} />,
    );
    const p = el.querySelector(".block-link-page__header > p")!;
    expect(p.className).toBe("block-link-page__description text-default-body-medium");
    expect(p.textContent).toBe("Notes on engines.");
  });

  it("lists the links in a nav named Links, one full-width button each", async () => {
    const el = await render(<LinkPage name="Vinny" links={links} />);
    const nav = el.querySelector("nav.block-link-page__nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Links");
    const items = [
      ...nav.querySelectorAll(":scope > ul.block-link-page__links > li.block-link-page__item"),
    ];
    expect(items).toHaveLength(3);
    const anchors = items.map((li) => li.querySelector(":scope > a.btn.block-link-page__link")!);
    expect(anchors.map((a) => a.getAttribute("href"))).toEqual(["/docs", "/builder", "/source"]);
    // The featured one is the primary button, the rest secondary.
    expect(anchors.map((a) => a.classList.contains("btn--primary"))).toEqual([true, false, false]);
    expect(anchors.map((a) => a.classList.contains("btn--secondary"))).toEqual([false, true, true]);
    expect(anchors.every((a) => a.classList.contains("btn--lg"))).toBe(true);
    expect(anchors.every((a) => a.hasAttribute("data-block-link"))).toBe(true);
    // No data field leaks onto the element.
    expect(anchors[0]!.hasAttribute("featured")).toBe(false);
    expect(anchors[1]!.hasAttribute("description")).toBe(false);

    const relabelled = await render(<LinkPage name="Vinny" linksLabel="Pages" links={links} />);
    expect(relabelled.querySelector("nav")!.getAttribute("aria-label")).toBe("Pages");
  });

  it("sets a link's icon before its label, and its description under it", async () => {
    const el = await render(<LinkPage name="Vinny" links={links} />);
    const [plain, rich] = [...el.querySelectorAll(".block-link-page__link")];
    expect(classes(plain!)).toEqual(["block-link-page__text"]);
    expect(classes(plain!.querySelector(".block-link-page__text"))).toEqual([
      "block-link-page__label",
    ]);
    expect([...rich!.children].map((c) => c.className)).toEqual(["icon", "block-link-page__text"]);
    expect(rich!.querySelector(".icon > svg[data-icon=globe]")).not.toBeNull();
    expect(classes(rich!.querySelector(".block-link-page__text"))).toEqual([
      "block-link-page__label",
      "block-link-page__detail text-default-body-small",
    ]);
    expect(rich!.querySelector(".block-link-page__label")!.textContent).toBe("Theme Builder");
    expect(rich!.querySelector(".block-link-page__detail")!.textContent).toBe(
      "Pick a colour, export a theme",
    );
    // A labelled button, however it is drawn.
    expect(rich!.classList.contains("btn--icon-only")).toBe(false);
  });

  it("draws socials as a named list: an icon named by its label, or a text link", async () => {
    const el = await render(<LinkPage name="Vinny" links={links} socials={socials} />);
    const list = el.querySelector(".block-link-page__inner > ul.block-link-page__socials")!;
    expect(list.getAttribute("aria-label")).toBe("Social profiles");
    const [icon, text] = [...list.querySelectorAll(":scope > li > a")];
    expect(icon!.getAttribute("aria-label")).toBe("Mastodon");
    expect(icon!.getAttribute("href")).toBe("/mastodon");
    expect(icon!.textContent).toBe("");
    expect(icon!.classList.contains("btn--ghost")).toBe(true);
    expect(icon!.classList.contains("btn--icon-only")).toBe(true);
    expect(icon!.querySelector("svg[data-icon=at]")).not.toBeNull();
    expect(text!.textContent).toBe("Newsletter");
    expect(text!.classList.contains("btn--link-neutral")).toBe(true);
    expect(text!.hasAttribute("aria-label")).toBe(false);

    const relabelled = await render(
      <LinkPage name="Vinny" links={links} socials={socials} socialsLabel="Elsewhere" />,
    );
    expect(relabelled.querySelector(".block-link-page__socials")!.getAttribute("aria-label")).toBe(
      "Elsewhere",
    );
  });

  it("draws nothing it has nothing for", async () => {
    const el = await render(<LinkPage name="Vinny" links={[]} socials={[]} />);
    expect(classes(el.querySelector(".block-link-page__inner"))).toEqual([
      "block-link-page__header",
    ]);
    expect(el.querySelector("nav")).toBeNull();
    expect(el.querySelector("p")).toBeNull();
  });

  it("puts the footer at the foot", async () => {
    const el = await render(
      <LinkPage name="Vinny" links={links} socials={socials} footer="Made by hand" />,
    );
    expect(classes(el.querySelector(".block-link-page__inner"))).toEqual([
      "block-link-page__header",
      "block-link-page__nav",
      "block-link-page__socials",
      "block-link-page__footer text-default-body-small",
    ]);
    expect(el.querySelector(".block-link-page__footer")!.textContent).toBe("Made by hand");
  });

  it("names its tone, inverting the colour scheme for inverse, and drops fill when asked", async () => {
    const el = await render(<LinkPage name="Vinny" tone="inverse" fill={false} links={links} />);
    const root = el.firstElementChild!;
    expect(root.className).toBe("block-link-page block-link-page--tone-inverse");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    const subtle = await render(<LinkPage name="Vinny" tone="subtle" links={links} />);
    expect(subtle.firstElementChild!.classList.contains("block-link-page--tone-subtle")).toBe(true);
    expect(subtle.firstElementChild!.hasAttribute("data-tone")).toBe(false);
  });

  it("takes another heading level", async () => {
    const el = await render(<LinkPage name="Vinny" headingLevel={2} links={links} />);
    expect(el.querySelector("h2.block-link-page__name")).not.toBeNull();
    expect(el.querySelector("h1")).toBeNull();
  });

  it("renders links through their own render, then renderLink, chaining onClick", async () => {
    const own = vi.fn();
    const clicked = vi.fn();
    const el = await render(
      <LinkPage
        name="Vinny"
        links={[
          {
            label: "Docs",
            href: "/docs",
            render: <button type="button" data-own="" onClick={own} />,
            onClick: clicked,
          },
          { label: "Source", href: "/source" },
        ]}
        socials={[{ label: "Mastodon", href: "/mastodon", icon: At }]}
        renderLink={(link) => <button type="button" data-to={link.href} />}
      />,
    );
    const [first, second] = [...el.querySelectorAll(".block-link-page__link")];
    expect(first!.hasAttribute("data-own")).toBe(true);
    expect(first!.hasAttribute("data-to")).toBe(false);
    expect(second!.getAttribute("data-to")).toBe("/source");
    expect(el.querySelector(".block-link-page__socials button")!.getAttribute("data-to")).toBe(
      "/mastodon",
    );
    await act(async () => (first as HTMLElement).click());
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("forwards its ref, joins a className and renders as main", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <LinkPage
        ref={ref}
        className="mine"
        render={<main className="theirs" />}
        name="Vinny"
        links={links}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("MAIN");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.classList.contains("block-link-page")).toBe(true);
  });

  it("stamps the page's direction on its avatar, and nothing else changes", () => {
    const ui = (
      <LinkPage name="Vinny Rossi" links={links} socials={socials} footer="Made by hand" />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const tone of ["default", "inverse"] as const) {
      const el = await hydrates(
        <LinkPage
          tone={tone}
          name="Vinny Rossi"
          avatar="/vinny.png"
          description="Notes on engines."
          links={links}
          socials={socials}
          footer={<p>Made by hand</p>}
        />,
        tone,
      );
      expect(el.querySelectorAll(".block-link-page__link")).toHaveLength(3);
      await act(async () => unmount!());
      unmount = undefined;
      el.remove();
    }
  });
});
