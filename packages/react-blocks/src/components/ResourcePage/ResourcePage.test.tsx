// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { ResourcePage, type ResourcePagePanel, type ResourcePageProps } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The views and both panels are zag machines, and jsdom lacks these.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
// Unmounted, not just removed: the panels are portalled outside the host.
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

async function click(target: Element) {
  await act(async () => {
    (target as HTMLElement).click();
  });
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

/** Long enough for a dialog's own focus return, a frame and a task after it closes, and ours after it. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

const tabs = (el: Element) => [...el.querySelectorAll<HTMLElement>("[role='tab']")];
const selected = (el: Element) =>
  tabs(el).find((tab) => tab.getAttribute("aria-selected") === "true")?.textContent;
const region = (el: Element) => el.querySelector<HTMLElement>(".block-resource-page__region")!;
const sheet = () => document.querySelector<HTMLElement>(".block-resource-page__sheet");
const confirm = () => document.querySelector<HTMLElement>(".block-resource-page__confirm");
const button = (name: string, within: ParentNode = document) =>
  [...within.querySelectorAll("button")].find((b) => b.textContent === name)!;

const VIEWS = [
  { id: "all", label: "All", count: 12 },
  { id: "un paid", label: "Unpaid", count: 3 },
  { id: "refunded", label: "Refunded" },
];

const TABLE = <table data-testid="table" />;

const EDIT = {
  title: "Edit order",
  description: "Changes save when you press Save.",
  content: <input aria-label="Customer" />,
  submitLabel: "Save changes",
  cancelLabel: "Cancel",
  onSubmit: () => {},
};

const REMOVE = {
  title: "Delete this order?",
  description: "This can't be undone.",
  confirmLabel: "Delete order",
  cancelLabel: "Keep order",
  onConfirm: () => {},
};

describe("ResourcePage", () => {
  it("is a section with no padding and a full-width column, a heading and the table's region", async () => {
    const { el } = await render(<ResourcePage title="Orders" table={TABLE} />);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-none block-resource-page block-resource-page--ready",
    );
    const inner = section.querySelector(":scope > .block-section__inner")!;
    expect(inner.className).toBe("block-container block-container--full block-section__inner");
    const layout = inner.querySelector(":scope > .block-resource-page__layout")!;
    expect([...layout.children].map((c) => c.className)).toEqual([
      "block-resource-page__header",
      "block-resource-page__region",
    ]);
    const header = layout.firstElementChild!;
    expect([...header.children].map((c) => c.className)).toEqual(["page-header page-header--md"]);
    expect(header.querySelector("h1.page-header__title")!.textContent).toBe("Orders");

    const table = region(el);
    expect(table.tagName).toBe("SECTION");
    expect(table.getAttribute("aria-label")).toBe("Orders");
    expect(table.hasAttribute("aria-busy")).toBe(false);
    expect([...table.children].map((c) => c.className)).toEqual(["block-resource-page__table"]);
    expect(table.querySelector("[data-testid='table']")).not.toBeNull();
    // Nothing it wasn't given: no toolbar row, no live region, no panel.
    expect(el.querySelector("[role='status']")).toBeNull();
    expect(document.querySelector("[role='dialog'], [role='alertdialog']")).toBeNull();
  });

  it("draws the eyebrow, the description and the actions, at the heading level asked for", async () => {
    const { el } = await render(
      <ResourcePage
        eyebrow="Store"
        title="Orders"
        description="Every order, newest first."
        actions={<button type="button">New order</button>}
        headingLevel={2}
        padding="md"
        width="lg"
        table={TABLE}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toContain("block-section--padding-md");
    expect(section.querySelector(".block-container--lg")).not.toBeNull();
    const header = el.querySelector(".block-resource-page__header")!;
    expect(header.firstElementChild!.tagName).toBe("P");
    expect(header.firstElementChild!.className).toBe(
      "block-resource-page__eyebrow text-strong-body-small",
    );
    expect(header.firstElementChild!.textContent).toBe("Store");
    expect(header.querySelector("h2.page-header__title")!.textContent).toBe("Orders");
    expect(header.querySelector(".page-header__description")!.textContent).toBe(
      "Every order, newest first.",
    );
    expect(header.querySelector(".page-header__actions button")!.textContent).toBe("New order");
  });

  it("names the table's region by tableLabel, then titleText, then a string title", async () => {
    const { el, rerender } = await render(
      <ResourcePage title={<em>Orders</em>} titleText="Orders" table={TABLE} />,
    );
    expect(region(el).getAttribute("aria-label")).toBe("Orders");
    await rerender(<ResourcePage title={<em>Orders</em>} table={TABLE} />);
    expect(region(el).hasAttribute("aria-label")).toBe(false);
    await rerender(<ResourcePage title="Orders" tableLabel="All orders" table={TABLE} />);
    expect(region(el).getAttribute("aria-label")).toBe("All orders");
  });

  describe("views", () => {
    it("are tabs in a group named Views, inside the header, the first chosen", async () => {
      const { el } = await render(<ResourcePage title="Orders" views={VIEWS} table={TABLE} />);
      expect(el.querySelector(".page-header")!.className).toBe(
        "page-header page-header--md page-header--tabs",
      );
      const group = el.querySelector(".page-header__tabs > .block-resource-page__views")!;
      expect(group.getAttribute("role")).toBe("group");
      expect(group.getAttribute("aria-label")).toBe("Views");
      expect(group.querySelector(":scope > .tabs.tabs--horizontal")).not.toBeNull();
      expect(tabs(el).map((tab) => tab.getAttribute("data-value"))).toEqual(["0", "1", "2"]);
      expect(tabs(el).map((tab) => tab.textContent)).toEqual(["All12", "Unpaid3", "Refunded"]);
      expect(selected(el)).toBe("All12");
    });

    it("takes viewsLabel and defaultView, and draws no tabs for an empty list", async () => {
      const { el, rerender } = await render(
        <ResourcePage
          title="Orders"
          views={VIEWS}
          defaultView="refunded"
          viewsLabel="Saved views"
          table={TABLE}
        />,
      );
      expect(el.querySelector("[role='group']")!.getAttribute("aria-label")).toBe("Saved views");
      expect(selected(el)).toBe("Refunded");
      await rerender(<ResourcePage title="Orders" views={[]} table={TABLE} />);
      expect(el.querySelector(".block-resource-page__views")).toBeNull();
      expect(el.querySelector(".page-header--tabs")).toBeNull();
    });

    it("reports a chosen view's id and moves, uncontrolled", async () => {
      const onViewChange = vi.fn();
      const { el } = await render(
        <ResourcePage title="Orders" views={VIEWS} onViewChange={onViewChange} table={TABLE} />,
      );
      await click(tabs(el)[1]!);
      expect(onViewChange).toHaveBeenCalledTimes(1);
      expect(onViewChange).toHaveBeenCalledWith("un paid");
      expect(selected(el)).toBe("Unpaid3");
      // The chosen one again says nothing.
      await click(tabs(el)[1]!);
      expect(onViewChange).toHaveBeenCalledTimes(1);
    });

    it("holds a controlled view until the page moves it", async () => {
      const onViewChange = vi.fn();
      const ui = (view: string) => (
        <ResourcePage
          title="Orders"
          views={VIEWS}
          view={view}
          onViewChange={onViewChange}
          table={TABLE}
        />
      );
      const { el, rerender } = await render(ui("un paid"));
      expect(selected(el)).toBe("Unpaid3");
      await click(tabs(el)[2]!);
      expect(onViewChange).toHaveBeenCalledWith("refunded");
      expect(selected(el)).toBe("Unpaid3");
      await rerender(ui("refunded"));
      expect(selected(el)).toBe("Refunded");
      // An id no view has falls back to the first.
      await rerender(ui("gone"));
      expect(selected(el)).toBe("All12");
    });
  });

  describe("toolbar", () => {
    it("draws the search before the tools, and only what it was given", async () => {
      const { el, rerender } = await render(
        <ResourcePage
          title="Orders"
          search={{ placeholder: "Search orders" }}
          toolbar={<button type="button">Filters</button>}
          table={TABLE}
        />,
      );
      const toolbar = el.querySelector(".block-resource-page__toolbar")!;
      expect([...toolbar.children].map((c) => c.className)).toEqual([
        "block-resource-page__search",
        "block-resource-page__tools",
      ]);
      const input = toolbar.querySelector<HTMLInputElement>("input[type='search']")!;
      expect(input.getAttribute("aria-label")).toBe("Search");
      expect(input.placeholder).toBe("Search orders");
      expect(toolbar.querySelector(".block-resource-page__tools button")!.textContent).toBe(
        "Filters",
      );

      await rerender(
        <ResourcePage title="Orders" search={{ label: "Search orders" }} table={TABLE} />,
      );
      expect(
        [...el.querySelector(".block-resource-page__toolbar")!.children].map((c) => c.className),
      ).toEqual(["block-resource-page__search"]);
      expect(el.querySelector("input[type='search']")!.getAttribute("aria-label")).toBe(
        "Search orders",
      );

      await rerender(<ResourcePage title="Orders" toolbar={<i />} table={TABLE} />);
      expect(
        [...el.querySelector(".block-resource-page__toolbar")!.children].map((c) => c.className),
      ).toEqual(["block-resource-page__tools"]);
    });

    it("reports the search text, uncontrolled and controlled", async () => {
      const onQueryChange = vi.fn();
      const { el, rerender } = await render(
        <ResourcePage
          title="Orders"
          search={{}}
          defaultQuery="row"
          onQueryChange={onQueryChange}
          table={TABLE}
        />,
      );
      const input = () => el.querySelector<HTMLInputElement>("input[type='search']")!;
      expect(input().value).toBe("row");
      await type(el, "rowan");
      expect(onQueryChange).toHaveBeenLastCalledWith("rowan");
      expect(input().value).toBe("rowan");

      await rerender(
        <ResourcePage
          title="Orders"
          search={{}}
          query="held"
          onQueryChange={onQueryChange}
          table={TABLE}
        />,
      );
      await type(el, "typed");
      expect(onQueryChange).toHaveBeenLastCalledWith("typed");
      expect(input().value).toBe("held");
    });
  });

  describe("bulk bar", () => {
    it("is an empty polite live region at a count of 0", async () => {
      const { el } = await render(
        <ResourcePage
          title="Orders"
          selectedCount={0}
          bulkActions={<button type="button">Archive</button>}
          clearSelectionLabel="Clear selection"
          table={TABLE}
        />,
      );
      const bar = region(el).firstElementChild!;
      expect(bar.className).toBe("block-resource-page__bulk");
      expect([...bar.children].map((c) => c.className)).toEqual([
        "block-resource-page__count text-emphasis-body-medium",
      ]);
      const count = bar.firstElementChild!;
      expect(count.getAttribute("role")).toBe("status");
      expect(count.textContent).toBe("");
      expect(bar.nextElementSibling!.className).toBe("block-resource-page__table");
    });

    it("says the count, holds the actions and the clear button once rows are selected", async () => {
      const onBulkClear = vi.fn();
      const ui = (count: number) => (
        <ResourcePage
          title="Orders"
          selectedCount={count}
          bulkActions={<button type="button">Archive</button>}
          clearSelectionLabel="Clear selection"
          onBulkClear={onBulkClear}
          table={TABLE}
        />
      );
      const { el, rerender } = await render(ui(0));
      const status = el.querySelector("[role='status']")!;
      await rerender(ui(2));
      const bar = region(el).firstElementChild!;
      expect(bar.className).toBe("block-resource-page__bulk block-resource-page__bulk--active");
      // The same element, so the change is announced.
      expect(el.querySelector("[role='status']")).toBe(status);
      expect(status.textContent).toBe("Selected: 2");
      expect(bar.querySelector(".block-resource-page__bulk-actions button")!.textContent).toBe(
        "Archive",
      );
      const clear = bar.querySelector<HTMLElement>("button.block-resource-page__clear")!;
      expect(clear.textContent).toBe("Clear selection");
      // The live region holds the count alone.
      expect(status.contains(clear)).toBe(false);
      await click(clear);
      expect(onBulkClear).toHaveBeenCalledTimes(1);
      await rerender(ui(0));
      expect(status.textContent).toBe("");
      expect(el.querySelector(".block-resource-page__clear")).toBeNull();
    });

    it("takes selectedLabel, and draws no clear button without its label", async () => {
      const { el } = await render(
        <ResourcePage
          title="Orders"
          selectedCount={3}
          selectedLabel="Rows chosen: {count}"
          table={TABLE}
        />,
      );
      expect(el.querySelector("[role='status']")!.textContent).toBe("Rows chosen: 3");
      expect(el.querySelector(".block-resource-page__clear")).toBeNull();
      expect(el.querySelector(".block-resource-page__bulk-actions")).toBeNull();
    });
  });

  describe("state", () => {
    const slots = {
      loading: <p>Loading rows</p>,
      empty: <p>No orders yet</p>,
      error: <p>Could not load</p>,
    };

    it("draws a state's slot in place of the table, and marks a loading region busy", async () => {
      for (const state of ["loading", "empty", "error"] as const) {
        const { el } = await render(
          <ResourcePage title="Orders" state={state} {...slots} table={TABLE} footer={<nav />} />,
        );
        expect(el.querySelector("section")!.className, state).toContain(
          `block-resource-page--${state}`,
        );
        expect(
          [...region(el).children].map((c) => c.className),
          state,
        ).toEqual([
          `block-resource-page__state block-resource-page__state--${state}`,
          "block-resource-page__footer",
        ]);
        expect(el.querySelector("[data-testid='table']"), state).toBeNull();
        expect(region(el).getAttribute("aria-busy"), state).toBe(
          state === "loading" ? "true" : null,
        );
        await act(async () => unmount!());
        host.remove();
      }
      unmount = undefined;
    });

    it("leaves the table when the state has no slot, still busy while loading", async () => {
      const { el } = await render(<ResourcePage title="Orders" state="loading" table={TABLE} />);
      expect(el.querySelector("[data-testid='table']")).not.toBeNull();
      expect(el.querySelector(".block-resource-page__state")).toBeNull();
      expect(region(el).getAttribute("aria-busy")).toBe("true");
    });

    it("draws the footer under the table", async () => {
      const { el } = await render(
        <ResourcePage title="Orders" table={TABLE} footer={<nav aria-label="Pages" />} />,
      );
      expect([...region(el).children].map((c) => c.className)).toEqual([
        "block-resource-page__table",
        "block-resource-page__footer",
      ]);
    });
  });

  describe("panels", () => {
    /** A page that holds the panel, with a button of its own for each. */
    function Page(
      props: Partial<ResourcePageProps> & { log?: (panel: ResourcePagePanel) => void },
    ) {
      const { log, ...rest } = props;
      const [panel, setPanel] = useState<ResourcePagePanel>("none");
      return (
        <ResourcePage
          title="Orders"
          table={
            <>
              <button type="button" onClick={() => setPanel("edit")}>
                Edit
              </button>
              <button type="button" onClick={() => setPanel("delete")}>
                Delete
              </button>
            </>
          }
          panel={panel}
          onPanelChange={(next) => {
            log?.(next);
            setPanel(next);
          }}
          edit={EDIT}
          remove={REMOVE}
          {...(rest as object)}
        />
      );
    }

    it("renders no panel while closed, and none in server markup even when open", async () => {
      await render(<ResourcePage title="Orders" table={TABLE} edit={EDIT} remove={REMOVE} />);
      expect(sheet()).toBeNull();
      expect(confirm()).toBeNull();
      const html = renderToStaticMarkup(
        <ResourcePage title="Orders" table={TABLE} defaultPanel="edit" edit={EDIT} />,
      );
      expect(html).not.toContain("block-resource-page__sheet");
      expect(html).not.toContain('role="dialog"');
    });

    it("opens the edit sheet: a titled dialog around the page's form, with two buttons", async () => {
      await render(<Page />);
      await click(button("Edit"));
      await settle();
      const panel = sheet()!;
      expect(panel.getAttribute("role")).toBe("dialog");
      expect(panel.className).toContain("sheet__popup--end");
      expect(panel.className).toContain("sheet__popup--md");
      expect(
        panel.querySelector(".block-resource-page__sheet-head .dialog__title")!.textContent,
      ).toBe("Edit order");
      expect(panel.querySelector(".dialog__description")!.textContent).toBe(
        "Changes save when you press Save.",
      );
      expect(
        panel.querySelector(".block-resource-page__sheet-body input[aria-label='Customer']"),
      ).not.toBeNull();
      const footer = panel.querySelector(".dialog__footer.sheet__footer")!;
      expect([...footer.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
        "Cancel",
        "Save changes",
      ]);
      expect(confirm()).toBeNull();
    });

    it("reports a submit and stays open; the page closes it", async () => {
      const onSubmit = vi.fn();
      const log = vi.fn();
      await render(<Page log={log} edit={{ ...EDIT, onSubmit }} />);
      await click(button("Edit"));
      await settle();
      await click(button("Save changes", sheet()!));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(log).not.toHaveBeenCalled();
      expect(sheet()).not.toBeNull();
    });

    it("marks a submitting sheet's button busy and swallows a second press", async () => {
      const onSubmit = vi.fn();
      await render(
        <ResourcePage
          title="Orders"
          table={TABLE}
          defaultPanel="edit"
          edit={{ ...EDIT, onSubmit, submitting: true }}
        />,
      );
      await settle();
      const save = button("Save changes", sheet()!);
      expect(save.getAttribute("aria-busy")).toBe("true");
      await click(save);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("closes the sheet from Cancel, its close button and Escape, focus back on the opener", async () => {
      const log = vi.fn();
      await render(<Page log={log} />);
      const opener = button("Edit");

      opener.focus();
      await click(opener);
      await settle();
      await click(button("Cancel", sheet()!));
      await settle();
      expect(sheet()).toBeNull();
      expect(log).toHaveBeenLastCalledWith("none");
      expect(document.activeElement).toBe(opener);

      await click(opener);
      await settle();
      await click(sheet()!.querySelector(".dialog__close")!);
      await settle();
      expect(sheet()).toBeNull();
      expect(document.activeElement).toBe(opener);

      await click(opener);
      await settle();
      await act(async () => {
        sheet()!.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
        );
      });
      await settle();
      expect(sheet()).toBeNull();
      expect(document.activeElement).toBe(opener);
      expect(log).toHaveBeenCalledTimes(3);
    });

    it("opens the delete dialog: an alertdialog with a destructive action", async () => {
      await render(<Page />);
      await click(button("Delete"));
      await settle();
      const panel = confirm()!;
      expect(panel.getAttribute("role")).toBe("alertdialog");
      expect(panel.querySelector(".dialog__title")!.textContent).toBe("Delete this order?");
      expect(panel.querySelector(".dialog__description")!.textContent).toBe(
        "This can't be undone.",
      );
      const buttons = [...panel.querySelectorAll<HTMLElement>(".dialog__footer button")];
      expect(buttons.map((b) => b.textContent)).toEqual(["Keep order", "Delete order"]);
      expect(buttons[1]!.className).toContain("btn--destructive");
      expect(sheet()).toBeNull();
    });

    it("reports a confirmed delete, then asks to close, focus back on the opener", async () => {
      const onConfirm = vi.fn();
      const log = vi.fn();
      await render(<Page log={log} remove={{ ...REMOVE, onConfirm }} />);
      const opener = button("Delete");
      opener.focus();
      await click(opener);
      await settle();
      await click(button("Delete order", confirm()!));
      await settle();
      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledWith("none");
      expect(confirm()).toBeNull();
      expect(document.activeElement).toBe(opener);
    });

    it("cancels a delete without confirming", async () => {
      const onConfirm = vi.fn();
      await render(<Page remove={{ ...REMOVE, onConfirm }} />);
      await click(button("Delete"));
      await settle();
      await click(button("Keep order", confirm()!));
      await settle();
      expect(confirm()).toBeNull();
      expect(onConfirm).not.toHaveBeenCalled();
    });

    it("stays open while the page holds a delete that is confirming", async () => {
      const onPanelChange = vi.fn();
      const onConfirm = vi.fn();
      await render(
        <ResourcePage
          title="Orders"
          table={TABLE}
          panel="delete"
          onPanelChange={onPanelChange}
          remove={{ ...REMOVE, onConfirm, confirming: true }}
        />,
      );
      await settle();
      const destroy = button("Delete order", confirm()!);
      expect(destroy.getAttribute("aria-busy")).toBe("true");
      await click(destroy);
      expect(onConfirm).not.toHaveBeenCalled();
      expect(confirm()).not.toBeNull();
    });

    it("opens a defaultPanel once mounted, and closes itself uncontrolled", async () => {
      const onPanelChange = vi.fn();
      await render(
        <ResourcePage
          title="Orders"
          table={TABLE}
          defaultPanel="delete"
          onPanelChange={onPanelChange}
          remove={REMOVE}
        />,
      );
      await settle();
      expect(confirm()).not.toBeNull();
      await click(button("Keep order", confirm()!));
      await settle();
      expect(confirm()).toBeNull();
      expect(onPanelChange).toHaveBeenCalledTimes(1);
      expect(onPanelChange).toHaveBeenCalledWith("none");
    });

    it("opens nothing for a panel it has no content for", async () => {
      await render(<ResourcePage title="Orders" table={TABLE} panel="edit" remove={REMOVE} />);
      await settle();
      expect(sheet()).toBeNull();
      expect(confirm()).toBeNull();
    });
  });

  it("forwards its ref, takes render and className, and hands tone on", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <ResourcePage
        ref={ref}
        render={<main />}
        tone="inverse"
        className="mine"
        title="Orders"
        table={TABLE}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(root.tagName).toBe("MAIN");
    expect(ref.current).toBe(root);
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.className).toContain("block-resource-page");
    expect(root.className).toContain("mine");
  });

  it("stamps the page's direction on its tabs and search, and nothing else changes", () => {
    const ui = (
      <ResourcePage
        title="Orders"
        views={VIEWS}
        search={{}}
        toolbar={<i />}
        selectedCount={2}
        clearSelectionLabel="Clear"
        table={TABLE}
      />
    );
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".tabs")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const cases: Partial<ResourcePageProps>[] = [
      {},
      { state: "loading", loading: <p>Loading</p> },
      { defaultPanel: "edit", edit: EDIT },
      { defaultPanel: "delete", remove: REMOVE },
    ];
    for (const [index, extra] of cases.entries()) {
      const ui = (
        <ResourcePage
          eyebrow="Store"
          title="Orders"
          description="Every order."
          actions={<button type="button">New order</button>}
          views={VIEWS}
          defaultView="refunded"
          search={{ placeholder: "Search orders" }}
          defaultQuery="row"
          toolbar={<button type="button">Filters</button>}
          selectedCount={2}
          bulkActions={<button type="button">Archive</button>}
          clearSelectionLabel="Clear selection"
          table={TABLE}
          footer={<nav aria-label="Pages" />}
          {...(extra as object)}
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
      await settle();
      expect(errors, String(index)).not.toHaveBeenCalled();
      errors.mockRestore();
      expect(selected(host), String(index)).toBe("Refunded");
      // A panel that starts open arrives once the page has loaded.
      expect(sheet() != null, String(index)).toBe(extra.defaultPanel === "edit");
      expect(confirm() != null, String(index)).toBe(extra.defaultPanel === "delete");
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
