// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import {
  CategoryFilters,
  type CategoryFiltersGroup,
  type CategoryFiltersValue,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The groups are a zag accordion and the ranges zag sliders: jsdom has neither
// CSS.escape nor ResizeObserver.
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

const GROUPS: CategoryFiltersGroup[] = [
  {
    type: "checkbox",
    id: "kind",
    label: "Kind",
    options: [
      { value: "planters", label: "Planters", count: 12 },
      { value: "tools", label: "Tools", count: 8 },
      { value: "books", label: "Books", count: 0, disabled: true },
    ],
  },
  {
    type: "radio",
    id: "rating",
    label: "Rating",
    options: [
      { value: "4", label: "4 stars and up" },
      { value: "3", label: "3 stars and up" },
    ],
  },
  { type: "range", id: "price", label: "Price", min: 0, max: 80, step: 5, valueLabel: "£{value}" },
];

const CHOSEN: CategoryFiltersValue = {
  kind: ["planters", "tools"],
  rating: ["4"],
  price: [10, 60],
};

const BASE = {
  groups: GROUPS,
  title: "Filters",
  triggerLabel: "Filter",
  applyLabel: "Show results",
} as const;

const text = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const panel = (el: Element) => el.querySelector(".block-category-filters__panel")!;
const chips = (scope: Element) =>
  [...scope.querySelectorAll(".block-category-filters__chip")].map(text);
const sheet = () => document.querySelector(".block-category-filters__sheet");

/** Tick a checkbox by its label, as a click on it does. */
async function tick(scope: Element, label: string) {
  const box = [...scope.querySelectorAll<HTMLElement>("label.checkbox")].find(
    (item) => text(item) === label,
  );
  if (!box) throw new Error(`no checkbox "${label}"`);
  await act(async () => box.querySelector<HTMLInputElement>("input")!.click());
}

async function click(target: Element | null | undefined) {
  if (!target) throw new Error("nothing to click");
  await act(async () => (target as HTMLElement).click());
}

describe("CategoryFilters", () => {
  it("renders the trigger and the panel, both, for CSS to choose between", async () => {
    const { el } = await render(<CategoryFilters {...BASE} />);
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(root.className).toBe("block-category-filters block-category-filters--responsive");
    const layout = root.querySelector(":scope > .block-category-filters__layout")!;
    expect([...layout.children].map((child) => child.className)).toEqual([
      "block-category-filters__bar",
      "block-category-filters__panel",
    ]);
    const trigger = layout.querySelector("button.block-category-filters__trigger")!;
    expect(trigger.className).toContain("btn--secondary");
    expect(trigger.getAttribute("type")).toBe("button");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(text(trigger)).toBe("Filter");
    // The Sheet's content is rendered only while it is open.
    expect(sheet()).toBeNull();
    expect(document.querySelector("[role='dialog']")).toBeNull();
  });

  it("names the panel by its title, an h2 that can take focus", async () => {
    const { el } = await render(<CategoryFilters {...BASE} />);
    const group = panel(el);
    expect(group.getAttribute("role")).toBe("group");
    const title = document.getElementById(group.getAttribute("aria-labelledby")!)!;
    expect(title.tagName).toBe("H2");
    expect(title.textContent).toBe("Filters");
    expect(title.getAttribute("tabindex")).toBe("-1");
    expect(title.className).toContain("block-category-filters__title");
  });

  it("draws a group an accordion item, all open, a heading level below the title", async () => {
    const { el } = await render(<CategoryFilters {...BASE} headingLevel={3} />);
    expect(panel(el).querySelector("h3.block-category-filters__title")).not.toBeNull();
    const triggers = [...panel(el).querySelectorAll(".accordion__trigger")];
    expect(triggers.map(text)).toEqual(["Kind", "Rating", "Price"]);
    expect(triggers.every((trigger) => trigger.getAttribute("aria-expanded") === "true")).toBe(
      true,
    );
    expect(triggers.every((trigger) => trigger.closest("h4") != null)).toBe(true);
    expect(panel(el).querySelector(".accordion")!.className).toContain("accordion--sm");
  });

  it("draws checkboxes with their counts, a radio group named by its label, and two sliders", async () => {
    const { el } = await render(<CategoryFilters {...BASE} />);
    const boxes = [
      ...panel(el).querySelectorAll("ul.block-category-filters__options label.checkbox"),
    ];
    expect(boxes.map(text)).toEqual(["Planters (12)", "Tools (8)", "Books (0)"]);
    expect(boxes[2]!.querySelector<HTMLInputElement>("input")!.disabled).toBe(true);

    const radios = panel(el).querySelector("[role='radiogroup']")!;
    expect(radios.getAttribute("aria-label")).toBe("Rating");
    expect([...radios.querySelectorAll(".radio-item")].map(text)).toEqual([
      "4 stars and up",
      "3 stars and up",
    ]);
    expect(radios.querySelector("input:checked")).toBeNull();

    const sliders = [
      ...panel(el).querySelectorAll(".block-category-filters__range [role='slider']"),
    ];
    expect(sliders.map((slider) => slider.getAttribute("aria-label"))).toEqual([
      "Minimum",
      "Maximum",
    ]);
    expect(sliders.map((slider) => slider.getAttribute("aria-valuenow"))).toEqual(["0", "80"]);
    expect(
      [...panel(el).querySelectorAll(".block-category-filters__range .range__value")].map(text),
    ).toEqual(["£0", "£80"]);
  });

  it("shows nothing chosen as no chips, no count and no clear button", async () => {
    const { el } = await render(<CategoryFilters {...BASE} clearLabel="Clear all" />);
    expect(el.querySelector(".block-category-filters__active")).toBeNull();
    expect(el.querySelector(".block-category-filters__count")).toBeNull();
    expect(el.querySelector(".block-category-filters__clear")).toBeNull();
  });

  it("shows what is chosen: ticks, chips in the groups' order, and the count in words", async () => {
    const { el } = await render(
      <CategoryFilters {...BASE} defaultValue={CHOSEN} clearLabel="Clear all" />,
    );
    expect(chips(panel(el))).toEqual(["Planters", "Tools", "4 stars and up", "£10 – £60"]);
    expect(
      [...panel(el).querySelectorAll(".block-category-filters__chip .tag__remove")].map((button) =>
        button.getAttribute("aria-label"),
      ),
    ).toEqual([
      "Remove filter: Planters",
      "Remove filter: Tools",
      "Remove filter: 4 stars and up",
      "Remove filter: £10 – £60",
    ]);
    expect(panel(el).querySelectorAll("label.checkbox input:checked")).toHaveLength(2);
    expect(panel(el).querySelector<HTMLInputElement>(".radio-item input:checked")!.value).toBe("4");
    expect(
      [...panel(el).querySelectorAll("[role='slider']")].map((s) =>
        s.getAttribute("aria-valuenow"),
      ),
    ).toEqual(["10", "60"]);

    const count = el.querySelector(
      ".block-category-filters__trigger .block-category-filters__count",
    )!;
    expect(count.querySelector("[aria-hidden='true']")!.textContent).toBe("4");
    expect(text(count.querySelector(".block-category-filters__sr"))).toBe("Active filters: 4");
    expect(text(panel(el).querySelector(".block-category-filters__clear"))).toBe("Clear all");
  });

  it("takes its screen-reader words from the caller", async () => {
    const { el } = await render(
      <CategoryFilters
        {...BASE}
        defaultValue={{ kind: ["tools"] }}
        removeLabel="{label} entfernen"
        activeCountLabel="{count} aktiv"
        rangeMinLabel="Von"
        rangeMaxLabel="Bis"
      />,
    );
    expect(el.querySelector(".tag__remove")!.getAttribute("aria-label")).toBe("Tools entfernen");
    expect(text(el.querySelector(".block-category-filters__sr"))).toBe("1 aktiv");
    expect(
      [...panel(el).querySelectorAll("[role='slider']")].map((s) => s.getAttribute("aria-label")),
    ).toEqual(["Von", "Bis"]);
  });

  it("hides the chips with showActive off, and keeps the count", async () => {
    const { el } = await render(
      <CategoryFilters {...BASE} defaultValue={CHOSEN} showActive={false} />,
    );
    expect(el.querySelector(".block-category-filters__active")).toBeNull();
    expect(el.querySelector(".block-category-filters__count")).not.toBeNull();
  });

  it("reports the whole value when a box is ticked or a radio chosen, and holds it", async () => {
    const onFiltersChange = vi.fn();
    const { el } = await render(<CategoryFilters {...BASE} onFiltersChange={onFiltersChange} />);
    await tick(panel(el), "Tools (8)");
    expect(onFiltersChange).toHaveBeenLastCalledWith({ kind: ["tools"] });
    await tick(panel(el), "Planters (12)");
    expect(onFiltersChange).toHaveBeenLastCalledWith({ kind: ["planters", "tools"] });
    await click(panel(el).querySelector(".radio-item input[value='3']"));
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      kind: ["planters", "tools"],
      rating: ["3"],
    });
    await tick(panel(el), "Tools (8)");
    expect(onFiltersChange).toHaveBeenLastCalledWith({ kind: ["planters"], rating: ["3"] });
    expect(onFiltersChange).toHaveBeenCalledTimes(4);
    expect(chips(panel(el))).toEqual(["Planters", "3 stars and up"]);
  });

  it("follows a controlled value, and changes nothing by itself", async () => {
    const onFiltersChange = vi.fn();
    const ui = (value: CategoryFiltersValue) => (
      <CategoryFilters {...BASE} value={value} onFiltersChange={onFiltersChange} />
    );
    const { el, rerender } = await render(ui({}));
    await tick(panel(el), "Tools (8)");
    expect(onFiltersChange).toHaveBeenCalledWith({ kind: ["tools"] });
    expect(chips(panel(el))).toEqual([]);
    await rerender(ui({ kind: ["tools"] }));
    expect(chips(panel(el))).toEqual(["Tools"]);
  });

  it("removes a chip, and moves focus to the one that took its place", async () => {
    const onFiltersChange = vi.fn();
    const { el } = await render(
      <CategoryFilters {...BASE} defaultValue={CHOSEN} onFiltersChange={onFiltersChange} />,
    );
    const removes = () => [...panel(el).querySelectorAll<HTMLElement>(".tag__remove")];
    await click(removes()[1]);
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      kind: ["planters"],
      rating: ["4"],
      price: [10, 60],
    });
    expect(document.activeElement).toBe(removes()[1]);
    expect(document.activeElement!.getAttribute("aria-label")).toBe(
      "Remove filter: 4 stars and up",
    );

    // The last chip gone: the one before it.
    await click(removes()[2]);
    expect(onFiltersChange).toHaveBeenLastCalledWith({ kind: ["planters"], rating: ["4"] });
    expect(document.activeElement).toBe(removes()[1]);

    // None left: the title.
    await click(removes()[1]);
    await click(removes()[0]);
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
    expect(document.activeElement).toBe(panel(el).querySelector(".block-category-filters__title"));
  });

  it("clears everything, and moves focus to the title", async () => {
    const onFiltersChange = vi.fn();
    const { el } = await render(
      <CategoryFilters
        {...BASE}
        defaultValue={CHOSEN}
        clearLabel="Clear all"
        onFiltersChange={onFiltersChange}
      />,
    );
    await click(panel(el).querySelector(".block-category-filters__clear"));
    expect(onFiltersChange).toHaveBeenCalledWith({});
    expect(el.querySelector(".block-category-filters__clear")).toBeNull();
    expect(chips(panel(el))).toEqual([]);
    expect(document.activeElement).toBe(panel(el).querySelector(".block-category-filters__title"));
  });

  it("announces resultsLabel after it changes, never at first", async () => {
    const ui = (label: string) => <CategoryFilters {...BASE} resultsLabel={label} />;
    const { el, rerender } = await render(ui("24 products"));
    const status = el.querySelector("p.block-category-filters__status")!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("");
    await rerender(ui("9 products"));
    expect(status.textContent).toBe("9 products");
  });

  it("has no live region without a resultsLabel", async () => {
    const { el } = await render(<CategoryFilters {...BASE} />);
    expect(el.querySelector("[role='status']")).toBeNull();
  });

  it("opens the Sheet from the trigger: the title, the filters, the count and the buttons", async () => {
    const { el } = await render(
      <CategoryFilters
        {...BASE}
        defaultValue={{ kind: ["tools"] }}
        clearLabel="Clear all"
        resultsLabel="8 products"
      />,
    );
    await click(el.querySelector(".block-category-filters__trigger"));
    const dialog = sheet()!;
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.className).toContain("sheet__popup--start");
    expect(dialog.className).toContain("sheet__popup--sm");
    const title = dialog.querySelector(".block-category-filters__title")!;
    expect(title.textContent).toBe("Filters");
    expect(dialog.getAttribute("aria-labelledby")).toBe(title.id);
    expect(chips(dialog)).toEqual(["Tools"]);
    expect(dialog.querySelectorAll(".accordion__trigger")).toHaveLength(3);
    const foot = dialog.querySelector(".sheet__footer.block-category-filters__footer")!;
    const results = foot.querySelector("p.block-category-filters__results")!;
    expect(results.getAttribute("role")).toBe("status");
    expect(results.textContent).toBe("8 products");
    expect(text(foot.querySelector(".block-category-filters__clear"))).toBe("Clear all");
    const apply = foot.querySelector("button.block-category-filters__apply")!;
    expect(apply.className).toContain("btn--primary");
    expect(apply.textContent).toBe("Show results");
    expect(
      el.querySelector(".block-category-filters__trigger")!.getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("shares one value between the panel and the Sheet, and closes from the apply button", async () => {
    const onFiltersChange = vi.fn();
    const { el } = await render(<CategoryFilters {...BASE} onFiltersChange={onFiltersChange} />);
    await click(el.querySelector(".block-category-filters__trigger"));
    await tick(sheet()!, "Planters (12)");
    expect(onFiltersChange).toHaveBeenLastCalledWith({ kind: ["planters"] });
    expect(chips(sheet()!)).toEqual(["Planters"]);
    expect(chips(panel(el))).toEqual(["Planters"]);

    // A chip removed in the Sheet keeps focus in the Sheet.
    await click(sheet()!.querySelector(".tag__remove"));
    expect(document.activeElement).toBe(sheet()!.querySelector(".block-category-filters__title"));

    await click(sheet()!.querySelector(".block-category-filters__apply"));
    expect(sheet()).toBeNull();
  });

  it("is only its panel when inline: no trigger, and no Sheet to open", async () => {
    const { el } = await render(
      <CategoryFilters variant="inline" groups={GROUPS} title="Filters" defaultValue={CHOSEN} />,
    );
    const root = el.firstElementChild!;
    expect(root.className).toBe("block-category-filters block-category-filters--inline");
    expect(root.querySelector(".block-category-filters__bar")).toBeNull();
    expect(root.querySelector(".block-category-filters__trigger")).toBeNull();
    expect(chips(panel(el))).toHaveLength(4);
  });

  it("lays out the content it is given beside the panel", async () => {
    const { el } = await render(
      <CategoryFilters {...BASE} resultsLabel="3 products">
        <p id="grid">Products</p>
      </CategoryFilters>,
    );
    const root = el.firstElementChild!;
    expect(root.className).toContain("block-category-filters--with-content");
    const layout = root.querySelector(".block-category-filters__layout")!;
    expect([...layout.children].map((child) => child.className.split(" ").pop())).toEqual([
      "block-category-filters__bar",
      "block-category-filters__panel",
      "block-category-filters__status",
      "block-category-filters__content",
    ]);
    expect(layout.querySelector(".block-category-filters__content > #grid")).not.toBeNull();
  });

  it("forwards its ref, takes render and className, and passes attributes on", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <CategoryFilters
        {...BASE}
        ref={ref}
        render={<aside className="theirs" />}
        className="mine"
        data-testid="filters"
      />,
    );
    const root = el.firstElementChild!;
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("ASIDE");
    expect(root.className).toContain("mine");
    expect(root.className).toContain("theirs");
    expect(root.getAttribute("data-testid")).toBe("filters");
  });

  it("changes nothing but the direction stamps under rtl", () => {
    // Without the range: its sliders mirror their own inline styles, which is
    // the library Range's doing and its own tests' to hold.
    const ui = (
      <CategoryFilters
        {...BASE}
        groups={GROUPS.slice(0, 2)}
        defaultValue={{ kind: ["tools"], rating: ["4"] }}
        clearLabel="Clear all"
        resultsLabel="8 products"
      >
        <p>Products</p>
      </CategoryFilters>
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(rtl).toContain('dir="rtl"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
  });

  it("hydrates its server markup without a mismatch", async () => {
    const ui = (
      <CategoryFilters
        {...BASE}
        defaultValue={CHOSEN}
        clearLabel="Clear all"
        resultsLabel="8 products"
      >
        <p>Products</p>
      </CategoryFilters>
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
