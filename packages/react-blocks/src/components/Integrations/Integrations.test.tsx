// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Integrations, type IntegrationItem, type IntegrationsFilter } from "../../index.js";
import { textOf } from "./text.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The filter is a zag segment group, which finds its inputs by escaped id and
// measures its indicator; jsdom has neither CSS.escape nor ResizeObserver.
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

/** Type into the search box as a reader would: React hears the native input event. */
async function type(el: Element, text: string) {
  const input = el.querySelector<HTMLInputElement>("input[type='search']")!;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Pick a filter segment by its text, as a click on its label does. */
async function pick(el: Element, label: string) {
  const segment = [...el.querySelectorAll<HTMLElement>(".segmented__item")].find(
    (item) => item.textContent === label,
  );
  if (!segment) throw new Error(`no segment "${label}"`);
  const radio = segment.querySelector<HTMLInputElement>("input")!;
  await act(async () => radio.focus());
  await act(async () => radio.click());
}

const Plug = (props: Record<string, unknown>) => <svg data-icon="plug" {...props} />;
const logo = (name: string) => <img src={`${name}.svg`} alt="" />;

const FILTER: IntegrationsFilter = {
  allLabel: "All",
  categories: [
    { id: "chat", label: "Communication" },
    { id: "files", label: "Storage" },
  ],
};

const ITEMS: IntegrationItem[] = [
  {
    name: "Relay",
    description: "Post updates to a channel.",
    categories: ["chat"],
    logo: logo("relay"),
    action: { label: "Connect Relay", href: "#relay" },
  },
  {
    id: "vault",
    name: "Vault",
    description: "Back up every export.",
    categories: ["files"],
    icon: Plug,
  },
  {
    name: (
      <>
        Beacon <span className="badge">New</span>
      </>
    ),
    description: "Alerts on your phone.",
    categories: ["chat"],
    logo: logo("beacon"),
    action: { label: "Connect Beacon", href: "#beacon" },
  },
];

const names = (el: Element) =>
  [...el.querySelectorAll(".block-integration__name")].map((name) => name.textContent);
const status = (el: Element) => el.querySelector(".block-integrations__status")!.textContent;

describe("Integrations", () => {
  it("renders a titled section over a grid of tiles, four across", async () => {
    const { el } = await render(
      <Integrations
        eyebrow="Integrations"
        title="Works with your tools"
        description="Connect the apps you already use."
        items={ITEMS}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-integrations block-integrations--grid block-integrations--align-start",
    );
    const title = section.querySelector(".section-header__title")!;
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);

    const body = section.querySelector(".block-integrations__layout > .block-integrations__body")!;
    // No filter and no search: no controls and no live region.
    expect([...body.children].map((child) => child.className)).toEqual([
      "block-integrations__list block-integrations__list--cols-4",
    ]);
    expect(names(el)).toEqual(["Relay", "Vault", "Beacon New"]);
    const items = [...body.querySelectorAll("ul > li.block-integration")];
    expect(items).toHaveLength(3);
  });

  it("makes a tile with an action one link, named by the integration", async () => {
    const { el } = await render(<Integrations title="Integrations" items={ITEMS} />);
    const [relay, vault] = [...el.querySelectorAll("li.block-integration")];
    const link = relay!.firstElementChild!;
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("#relay");
    expect(link.classList.contains("block-integration__tile")).toBe(true);
    expect(link.classList.contains("btn--link-neutral")).toBe(true);
    expect(link.hasAttribute("data-block-link")).toBe(true);
    expect([...link.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-integration__logo",
      "block-integration__name",
    ]);
    // The logo is decorative: the name beside it names the link.
    expect(link.querySelector(".block-integration__logo")!.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(link.textContent).toBe("Relay");
    // Without an action, a plain tile; an icon in a FeaturedIcon for want of a logo.
    const tile = vault!.firstElementChild!;
    expect(tile.tagName).toBe("DIV");
    expect(tile.className).toBe("block-integration__tile");
    expect(
      tile.querySelector(".block-integration__logo .featured-icon svg[data-icon='plug']"),
    ).not.toBe(null);
  });

  it("puts each integration in a card with a heading, its description and its link", async () => {
    const { el } = await render(
      <Integrations title="Integrations" variant="cards" items={ITEMS} />,
    );
    const list = el.querySelector("ul")!;
    expect(list.className).toBe(
      "block-grid block-grid--cols-3 block-grid--gap-md block-integrations__list",
    );
    const card = el.querySelector("li.block-integration > .card.block-integration__card")!;
    expect([...card.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-integration__header",
      "block-integration__description",
      "block-integration__action",
    ]);
    const name = card.querySelector(".block-integration__header > h3.block-integration__name")!;
    expect(name.textContent).toBe("Relay");
    const link = card.querySelector(".block-integration__action a")!;
    expect(link.textContent).toBe("Connect Relay");
    expect(link.classList.contains("btn--link")).toBe(true);
    // No action, no link.
    const vault = el.querySelectorAll("li.block-integration")[1]!;
    expect(vault.querySelector(".block-integration__action")).toBeNull();
  });

  it("takes its columns, and a heading level for the cards' names", async () => {
    const { el, rerender } = await render(
      <Integrations title="Integrations" columns={2} items={ITEMS} />,
    );
    expect(el.querySelector("ul")!.className).toBe(
      "block-integrations__list block-integrations__list--cols-2",
    );
    await rerender(
      <Integrations
        aria-label="Integrations"
        variant="cards"
        columns={4}
        headingLevel={3}
        items={ITEMS}
      />,
    );
    expect(el.querySelector("ul")!.classList.contains("block-grid--cols-4")).toBe(true);
    // No title: the names take the section's own level.
    expect(el.querySelector(".block-integration__name")!.tagName).toBe("H3");
    expect(el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("filters by category, all first, and says how many are left", async () => {
    const onCategoryChange = vi.fn();
    const { el } = await render(
      <Integrations
        title="Integrations"
        items={ITEMS}
        filter={FILTER}
        onCategoryChange={onCategoryChange}
        noResults="Nothing here yet."
      />,
    );
    const controls = el.querySelector(".block-integrations__body > .block-integrations__controls")!;
    const group = controls.querySelector(".block-integrations__filter > [role='radiogroup']")!;
    expect(group.getAttribute("aria-label")).toBe("Category");
    expect([...group.querySelectorAll(".segmented__item")].map((s) => s.textContent)).toEqual([
      "All",
      "Communication",
      "Storage",
    ]);
    const live = el.querySelector(".block-integrations__status")!;
    expect(live.getAttribute("role")).toBe("status");
    // Silent until something changes.
    expect(live.textContent).toBe("");

    await pick(el, "Storage");
    expect(onCategoryChange).toHaveBeenLastCalledWith("files");
    expect(names(el)).toEqual(["Vault"]);
    expect(status(el)).toBe("Results: 1");

    await pick(el, "All");
    expect(onCategoryChange).toHaveBeenLastCalledWith(null);
    expect(names(el)).toEqual(["Relay", "Vault", "Beacon New"]);
    expect(status(el)).toBe("Results: 3");
  });

  it("searches names, descriptions and category labels, and shows noResults for none", async () => {
    const onQueryChange = vi.fn();
    const { el } = await render(
      <Integrations
        title="Integrations"
        items={ITEMS}
        filter={FILTER}
        search={{ placeholder: "Search integrations" }}
        onQueryChange={onQueryChange}
        resultsLabel="{count} found"
        noResults={<p>No integration matches.</p>}
      />,
    );
    const input = el.querySelector<HTMLInputElement>(".block-integrations__search input")!;
    expect(input.getAttribute("aria-label")).toBe("Search");
    expect(input.getAttribute("placeholder")).toBe("Search integrations");

    await type(el, "backup");
    expect(names(el)).toEqual([]);
    await type(el, "back up");
    expect(onQueryChange).toHaveBeenLastCalledWith("back up");
    expect(names(el)).toEqual(["Vault"]);
    expect(status(el)).toBe("1 found");

    // A category's label, and the words in a name that is markup.
    await type(el, "communication");
    expect(names(el)).toEqual(["Relay", "Beacon New"]);
    await type(el, "new");
    expect(names(el)).toEqual(["Beacon New"]);

    await type(el, "zzz");
    expect(el.querySelector("ul")).toBeNull();
    const empty = el.querySelector(".block-integrations__body > .block-integrations__empty")!;
    expect(empty.textContent).toBe("No integration matches.");
    expect(status(el)).toBe("0 found");
  });

  it("applies the category and the search together", async () => {
    const { el } = await render(
      <Integrations
        title="Integrations"
        items={ITEMS}
        filter={FILTER}
        search={{ label: "Find an integration" }}
        defaultCategory="chat"
        defaultQuery="phone"
        noResults="None"
      />,
    );
    expect(el.querySelector("input[type='search']")!.getAttribute("aria-label")).toBe(
      "Find an integration",
    );
    expect(el.querySelector<HTMLInputElement>("input[type='search']")!.value).toBe("phone");
    expect(names(el)).toEqual(["Beacon New"]);
    await pick(el, "Storage");
    expect(el.querySelector(".block-integrations__empty")!.textContent).toBe("None");
  });

  it("follows a controlled category and query, and only asks to change them", async () => {
    const onCategoryChange = vi.fn();
    const onQueryChange = vi.fn();
    const props = {
      title: "Integrations",
      items: ITEMS,
      filter: FILTER,
      search: {},
      noResults: "None",
      onCategoryChange,
      onQueryChange,
    };
    const { el, rerender } = await render(<Integrations {...props} category="files" query="" />);
    expect(names(el)).toEqual(["Vault"]);
    await pick(el, "Communication");
    expect(onCategoryChange).toHaveBeenLastCalledWith("chat");
    expect(names(el)).toEqual(["Vault"]);
    await type(el, "relay");
    expect(onQueryChange).toHaveBeenLastCalledWith("relay");
    expect(el.querySelector<HTMLInputElement>("input[type='search']")!.value).toBe("");

    await rerender(<Integrations {...props} category="chat" query="relay" />);
    expect(names(el)).toEqual(["Relay"]);
    expect(status(el)).toBe("Results: 1");
    // A category the filter doesn't list is all of them, in the filter and the list.
    await rerender(<Integrations {...props} category="billing" query="" />);
    expect(names(el)).toEqual(["Relay", "Vault", "Beacon New"]);
    const checked = el.querySelector(".segmented__item[data-state='checked']")!;
    expect(checked.textContent).toBe("All");
  });

  it("narrows by a control only while it is shown", async () => {
    // A category with no filter, and a query with no search, change nothing.
    const { el } = await render(
      <Integrations
        title="Integrations"
        items={ITEMS}
        defaultCategory="files"
        defaultQuery="zzz"
      />,
    );
    expect(names(el)).toHaveLength(3);
    expect(el.querySelector(".block-integrations__controls")).toBeNull();
    expect(el.querySelector(".block-integrations__status")).toBeNull();
  });

  it("centres its heading and controls, and takes render, a ref and renderLink", async () => {
    const ref = createRef<HTMLElement>();
    const renderLink = vi.fn(() => <button type="button" className="router" />);
    const { el } = await render(
      <Integrations
        ref={ref}
        render={<article />}
        tone="subtle"
        align="center"
        title="Integrations"
        items={ITEMS}
        renderLink={renderLink}
      />,
    );
    const article = el.querySelector("article")!;
    expect(ref.current).toBe(article);
    expect(article.classList.contains("block-integrations--align-center")).toBe(true);
    expect(article.classList.contains("block-section--subtle")).toBe(true);
    expect(article.querySelector(".section-header")!.className).toContain("section-header--center");
    expect(renderLink).toHaveBeenCalledTimes(2);
    expect(
      el.querySelector("li.block-integration > button.router.block-integration__tile"),
    ).not.toBe(null);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <Integrations
        title="Integrations"
        items={ITEMS}
        filter={FILTER}
        search={{ placeholder: "Search" }}
        defaultCategory="chat"
        noResults="None"
      />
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

describe("textOf", () => {
  it("reads the words out of markup", () => {
    expect(textOf("Relay")).toBe("Relay");
    expect(textOf(42)).toBe("42");
    expect(textOf(null)).toBe("");
    expect(textOf(false)).toBe("");
    expect(
      textOf(
        <>
          Beacon <b>New</b>
          {null}
        </>,
      ),
    ).toBe("Beacon  New ");
  });
});
