// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Changelog, type ChangelogRelease } from "../../index.js";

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

const releases: ChangelogRelease[] = [
  {
    version: "6.4.0",
    date: "12 December 2026",
    dateTime: "2026-12-12",
    badge: "Latest",
    title: "Charts in every library",
    summary: "Forty-four chart types, one palette.",
    changes: [
      { type: "fixed", text: "Menus close on Escape.", href: "/pull/412" },
      { type: "added", text: "A radar chart." },
      { text: "Housekeeping." },
      { type: "added", text: "A funnel chart." },
    ],
  },
  { id: "v6-3-0", version: "6.3.0", date: "9 December 2026" },
  { version: "6.2.0" },
];

const classes = (el: Element | null) => [...(el?.children ?? [])].map((c) => c.className);

describe("Changelog", () => {
  it("renders a section named by its title, a rail by default, its heading at the start", async () => {
    const el = await render(
      <Changelog
        eyebrow="Releases"
        title="Changelog"
        description="What changed."
        releases={releases}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    expect(root.className).toBe(
      "block-section block-section--default block-section--padding-md block-changelog block-changelog--rail block-changelog--align-start",
    );
    const title = document.getElementById(root.getAttribute("aria-labelledby")!)!;
    expect(title.textContent).toBe("Changelog");
    expect(title.closest("h2")).not.toBeNull();
    expect(root.querySelector(".section-header")!.classList.contains("section-header--lg")).toBe(
      true,
    );
    const layout = root.querySelector(".block-section__inner > .block-changelog__layout")!;
    expect([...layout.children].map((c) => c.tagName)).toEqual(["DIV", "OL"]);
    expect(layout.querySelector(":scope > ol")!.className).toBe("block-changelog__list");
  });

  it("draws each release as an article with its id, in the order given", async () => {
    const el = await render(<Changelog title="Changelog" releases={releases} />);
    const items = [...el.querySelectorAll("ol.block-changelog__list > li.block-changelog__item")];
    expect(items).toHaveLength(3);
    const articles = items.map(
      (li) => li.querySelector(":scope > article.block-changelog__release")!,
    );
    // The release's id, or its version.
    expect(articles.map((a) => a.id)).toEqual(["6.4.0", "v6-3-0", "6.2.0"]);
    expect(classes(articles[0]!)).toEqual(["block-changelog__meta", "block-changelog__body"]);
  });

  it("sets the version as a heading under the title, linking to its own anchor", async () => {
    const el = await render(<Changelog title="Changelog" releases={releases} />);
    const meta = el.querySelector(".block-changelog__meta")!;
    expect([...meta.children].map((c) => c.tagName)).toEqual(["H3", "SPAN", "TIME"]);
    const heading = meta.querySelector("h3")!;
    expect(heading.className).toBe("block-changelog__version text-strong-heading-small");
    const anchor = heading.querySelector(":scope > a.block-changelog__anchor")!;
    expect(anchor.getAttribute("href")).toBe("#6.4.0");
    expect(anchor.textContent).toBe("6.4.0");
    // A custom id is the anchor too.
    expect(el.querySelector("#v6-3-0 .block-changelog__anchor")!.getAttribute("href")).toBe(
      "#v6-3-0",
    );

    const badge = meta.querySelector(":scope > .tag")!;
    expect(badge.className).toContain("block-changelog__badge");
    expect(badge.classList.contains("tag--brand")).toBe(true);
    expect(badge.classList.contains("tag--sm")).toBe(true);
    expect(badge.textContent).toBe("Latest");

    const time = meta.querySelector("time")!;
    expect(time.className).toBe("block-changelog__date text-default-body-small");
    expect(time.getAttribute("datetime")).toBe("2026-12-12");
    expect(time.textContent).toBe("12 December 2026");
  });

  it("omits what a release doesn't have", async () => {
    const el = await render(<Changelog title="Changelog" releases={releases} />);
    const second = el.querySelector("#v6-3-0")!;
    expect(
      [...second.querySelector(".block-changelog__meta")!.children].map((c) => c.tagName),
    ).toEqual(["H3", "TIME"]);
    // A date with no machine-readable value has no datetime.
    expect(second.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    expect(second.querySelector(".block-changelog__body")!.children).toHaveLength(0);
    const third = el.querySelector('[id="6.2.0"]')!;
    expect(third.querySelector("time")).toBeNull();
    expect(third.querySelector(".tag")).toBeNull();
  });

  it("steps the version one level under the title, and takes the title's own without one", async () => {
    const h4 = await render(<Changelog title="Changelog" headingLevel={3} releases={releases} />);
    expect(h4.querySelector("h4.block-changelog__version")).not.toBeNull();
    const capped = await render(
      <Changelog title="Changelog" headingLevel={6} releases={releases} />,
    );
    expect(capped.querySelector("h6.block-changelog__version")).not.toBeNull();
    const untitled = await render(
      <Changelog aria-label="Changelog" headingLevel={2} releases={releases} />,
    );
    expect(untitled.querySelector("h2.block-changelog__version")).not.toBeNull();
    const root = untitled.firstElementChild!;
    expect(root.getAttribute("aria-label")).toBe("Changelog");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header")).toBeNull();
  });

  it("sets the headline, the summary, the content and then the changes", async () => {
    const el = await render(
      <Changelog
        title="Changelog"
        releases={[{ ...releases[0]!, content: <div data-testid="prose">Notes</div> }]}
      />,
    );
    const body = el.querySelector(".block-changelog__body")!;
    expect(classes(body)).toEqual([
      "block-changelog__title text-strong-body-large",
      "block-changelog__summary text-default-body-medium",
      "block-changelog__content",
      "block-changelog__groups",
    ]);
    expect(body.querySelector("p.block-changelog__title")!.textContent).toBe(
      "Charts in every library",
    );
    expect(body.querySelector(".block-changelog__content > [data-testid=prose]")!.textContent).toBe(
      "Notes",
    );
  });

  it("groups a release's changes by kind, each under one Tag, the unnamed last", async () => {
    const el = await render(<Changelog title="Changelog" releases={releases} />);
    const groups = [
      ...el.querySelectorAll("ul.block-changelog__groups > li.block-changelog__group"),
    ];
    expect(
      groups.map((g) => [
        g.querySelector(":scope > .tag.block-changelog__kind")?.textContent ?? null,
        [...g.querySelectorAll(":scope > ul.block-changelog__changes > li")].map(
          (li) => li.querySelector(".block-changelog__change-text")!.textContent,
        ),
      ]),
    ).toEqual([
      ["Added", ["A radar chart.", "A funnel chart."]],
      ["Fixed", ["Menus close on Escape."]],
      [null, ["Housekeeping."]],
    ]);
    const added = groups[0]!.querySelector(".tag")!;
    expect(added.classList.contains("tag--success")).toBe(true);
    expect(added.classList.contains("tag--sm")).toBe(true);
    expect(groups[1]!.querySelector(".tag")!.classList.contains("tag--neutral")).toBe(true);
    expect(groups[0]!.querySelector("ul")!.className).toBe(
      "block-changelog__changes text-default-body-medium",
    );
  });

  it("keeps the caller's order with a Tag a line when not grouping", async () => {
    const el = await render(
      <Changelog title="Changelog" groupChanges={false} releases={releases} />,
    );
    expect(el.querySelector(".block-changelog__groups")).toBeNull();
    const list = el.querySelector(".block-changelog__body > ul")!;
    expect(list.className).toBe(
      "block-changelog__changes block-changelog__changes--flat text-default-body-medium",
    );
    const lines = [...list.querySelectorAll(":scope > li.block-changelog__change")];
    expect(
      lines.map((li) => [
        li.querySelector(":scope > .tag.block-changelog__kind")?.textContent ?? null,
        li.querySelector(":scope > .block-changelog__change-main > .block-changelog__change-text")!
          .textContent,
      ]),
    ).toEqual([
      ["Fixed", "Menus close on Escape."],
      ["Added", "A radar chart."],
      [null, "Housekeeping."],
      ["Added", "A funnel chart."],
    ]);
  });

  it("takes its own words for the kinds, one at a time", async () => {
    const el = await render(
      <Changelog title="Changelog" changeLabels={{ added: "New" }} releases={releases} />,
    );
    expect([...el.querySelectorAll(".block-changelog__kind")].map((t) => t.textContent)).toEqual([
      "New",
      "Fixed",
    ]);
  });

  it("ends a change that has an href with an icon link named for it", async () => {
    const el = await render(<Changelog title="Changelog" releases={releases} />);
    const links = [...el.querySelectorAll(".block-changelog__change-link")];
    expect(links).toHaveLength(1);
    const link = links[0]!;
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/pull/412");
    expect(link.getAttribute("aria-label")).toBe("View change: Menus close on Escape.");
    expect(link.classList.contains("btn--ghost")).toBe(true);
    expect(link.classList.contains("btn--icon-only")).toBe(true);
    expect(link.previousElementSibling!.className).toBe("block-changelog__change-text");

    const renamed = await render(
      <Changelog title="Changelog" changeLinkLabel="Pull request" releases={releases} />,
    );
    expect(renamed.querySelector(".block-changelog__change-link")!.getAttribute("aria-label")).toBe(
      "Pull request: Menus close on Escape.",
    );
  });

  it("renders a change's link through renderLink", async () => {
    const el = await render(
      <Changelog
        title="Changelog"
        releases={releases}
        renderLink={(link) => <button type="button" data-to={link.href} />}
      />,
    );
    const link = el.querySelector("button.block-changelog__change-link")!;
    expect(link.getAttribute("data-to")).toBe("/pull/412");
  });

  it("names its variant and alignment, and hands tone, padding and width to the section", async () => {
    const el = await render(
      <Changelog
        title="Changelog"
        variant="list"
        align="center"
        tone="inverse"
        padding="lg"
        width="md"
        releases={releases}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.className).toBe(
      "block-section block-section--inverse block-section--padding-lg block-changelog block-changelog--list block-changelog--align-center",
    );
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(
      root.querySelector(".block-section__inner")!.classList.contains("block-container--md"),
    ).toBe(true);
    expect(
      root.querySelector(".section-header")!.classList.contains("section-header--center"),
    ).toBe(true);
  });

  it("puts the footer under the list, and draws an empty list for no releases", async () => {
    const el = await render(
      <Changelog title="Changelog" releases={[]} footer={<a href="/old">Older</a>} />,
    );
    const layout = el.querySelector(".block-changelog__layout")!;
    expect(classes(layout).slice(1)).toEqual(["block-changelog__list", "block-changelog__footer"]);
    expect(layout.querySelector("ol")!.children).toHaveLength(0);
    expect(layout.querySelector(".block-changelog__footer > a")!.textContent).toBe("Older");
  });

  it("forwards its ref, joins a className and renders as another element", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Changelog
        ref={ref}
        className="mine"
        render={<div className="theirs" />}
        data-testid="log"
        title="Changelog"
        releases={releases}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("mine")).toBe(true);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.classList.contains("block-changelog")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("log");
  });

  it("is the same markup in either direction", () => {
    const ui = <Changelog title="Changelog" releases={releases} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    // Nothing in a changelog carries a direction of its own: the page's does it all.
    expect(rtl).toBe(ltr);
    expect(ltr).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const variant of ["rail", "list"] as const) {
      for (const groupChanges of [true, false]) {
        const el = await hydrates(
          <Changelog
            variant={variant}
            groupChanges={groupChanges}
            title="Changelog"
            releases={[{ ...releases[0]!, content: <p>Notes</p> }, releases[1]!]}
            footer={<p>Older</p>}
          />,
          `${variant} ${groupChanges}`,
        );
        expect(el.querySelectorAll("article")).toHaveLength(2);
        await act(async () => unmount!());
        unmount = undefined;
        el.remove();
      }
    }
  });
});
