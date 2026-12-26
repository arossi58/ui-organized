import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, type App } from "vue";
import { registerIconSet } from "@ui-organized/vue";
import DataTable from "./DataTable.vue";
import type { TableColumn, TableFilterInput } from "../core/types.js";

/**
 * The markup contract for where the selection's bulk actions sit, mirroring
 * React's "the selection's bulk actions" suite.
 *
 * While rows are selected, the bulk actions take the place of the toolbar's own
 * controls: deciding what to do with the selection comes before sorting or
 * filtering further. Asserted structurally — which element holds what —
 * because that is the part a stylesheet cannot recover from.
 */

interface Row {
  id: string;
  name: string;
  role: string;
  seats: number;
}

const DATA: Row[] = [
  { id: "a", name: "Vinny", role: "Engineer", seats: 3 },
  { id: "b", name: "Tony", role: "Admin", seats: 1 },
  { id: "c", name: "Carmela", role: "Engineer", seats: 7 },
];

const COLUMNS: TableColumn<Row>[] = [
  { accessorKey: "name", header: "Name", meta: { primary: true } },
  { accessorKey: "role", header: "Role", meta: { filter: true } },
  { accessorKey: "seats", header: "Seats", meta: { align: "end" } },
];

let app: App | undefined;

beforeAll(() => {
  // A stub set, so icons resolve without the "no icon set registered" warning.
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  } as never);
  // The virtualizer and the responsive watcher both want one; jsdom ships neither.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof matchMedia;
});

afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
});

async function withBulk(defaultFilters?: TableFilterInput[]) {
  const container = document.createElement("div");
  document.body.append(container);
  app = createApp({
    render: () =>
      h(DataTable as never, {
        label: "Team",
        columns: COLUMNS,
        data: DATA,
        getRowId: (row: Row) => row.id,
        selection: "multiple",
        defaultFilters,
        bulkActions: [{ id: "export", label: "Export", onRun: () => {} }],
      }),
  });
  app.mount(container);
  await nextTick();
  return container;
}

async function press(element: Element | null, key: string) {
  element?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  await nextTick();
  await nextTick();
}

const toolbar = (dom: HTMLElement) => dom.querySelector(".data-table__toolbar");

describe("the selection's bulk actions", () => {
  it("are absent, and the sub-bar too, while nothing is filtered or selected", async () => {
    const dom = await withBulk();
    expect(dom.querySelector(".data-table__selection-bar")).toBeNull();
    expect(dom.querySelector(".data-table__subbar")).toBeNull();
    expect(toolbar(dom)?.querySelector('[aria-label="Add filter"]')).not.toBeNull();
  });

  it("replace the sort, filter and table actions in the toolbar row", async () => {
    const dom = await withBulk();
    await press(dom.querySelector('[data-cell="0:1"]'), " ");

    const bar = toolbar(dom)?.querySelector(".data-table__selection-bar");
    expect(bar).not.toBeNull();
    // A plain labelled group, not a `role="toolbar"` with its own surface.
    expect(bar?.getAttribute("role")).toBe("group");
    expect(bar?.classList.contains("toolbar")).toBe(false);
    expect(toolbar(dom)?.querySelector('[aria-label="Add filter"]')).toBeNull();
    // Search stays: it narrows what is on screen, not what is selected.
    expect(toolbar(dom)?.querySelector('input[type="search"]')).not.toBeNull();
    expect(dom.querySelectorAll(".data-table__selection-bar")).toHaveLength(1);
  });

  it("leave the filter chips on the line below", async () => {
    const dom = await withBulk([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    await press(dom.querySelector('[data-cell="0:1"]'), " ");

    const subbar = dom.querySelector(".data-table__subbar");
    expect(subbar?.querySelector(".data-table__filters")).not.toBeNull();
    expect(subbar?.querySelector(".data-table__selection-bar")).toBeNull();
    expect(toolbar(dom)?.querySelector(".data-table__selection-bar")).not.toBeNull();
  });
});

/**
 * Column reordering: header move buttons, a toolbar-switched mode, and
 * Alt+Arrow on a focused header. Mirrors React's "column reordering"; dragging
 * is native drag and drop, which jsdom does not implement.
 */
describe("a click on a row", () => {
  // Mirrors React's: a row with `onRowClick` opens on a click, and the row's own
  // controls keep their clicks (#281).
  async function clickable() {
    const opened: string[] = [];
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns: COLUMNS,
          data: DATA,
          getRowId: (row: Row) => row.id,
          selection: "multiple",
          rowActions: [{ id: "edit", label: "Edit", onRun: () => {} }],
          onRowClick: (row: Row) => opened.push(row.id),
        }),
    });
    app.mount(container);
    await nextTick();
    const row = (id: string) =>
      [...container.querySelectorAll<HTMLElement>(".data-table__body .data-table__row")].find(
        (tr) => tr.textContent?.includes(DATA.find((r) => r.id === id)!.name),
      )!;
    return { opened, row };
  }
  const click = async (element: Element | null) => {
    expect(element).not.toBeNull();
    (element as HTMLElement).click();
    await nextTick();
  };

  it("opens the row from its text", async () => {
    const { opened, row } = await clickable();
    await click(row("b").querySelector('[data-cell$=":2"]'));
    expect(opened).toEqual(["b"]);
  });

  it("leaves its checkbox and actions button to themselves", async () => {
    const { opened, row } = await clickable();
    await click(row("b").querySelector('input[type="checkbox"]'));
    await click(row("b").querySelector("label.checkbox"));
    await click(row("b").querySelector('button[aria-label="Row actions"]'));
    expect(opened).toEqual([]);
  });
});

describe("column reordering", () => {
  async function reorderable(setting: "always" | "toggle", extra: Record<string, unknown> = {}) {
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns: COLUMNS,
          data: DATA,
          getRowId: (row: Row) => row.id,
          reorderable: setting,
          ...extra,
        }),
    });
    app.mount(container);
    await nextTick();
    return container;
  }
  const headers = (dom: HTMLElement) =>
    [...dom.querySelectorAll("thead th")]
      .map((cell) => cell.textContent?.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  const button = (dom: HTMLElement, label: string) =>
    dom.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const click = async (element: HTMLElement | null) => {
    element?.click();
    await nextTick();
    await nextTick();
  };

  it("moves a column one place with its header buttons, disabled at the ends", async () => {
    const dom = await reorderable("always");
    const names = COLUMNS.map((column) => column.header as string);
    expect(headers(dom)).toEqual(names);
    expect(button(dom, `Move ${names[0]} left`)?.disabled).toBe(true);
    expect(button(dom, `Move ${names[names.length - 1]} right`)?.disabled).toBe(true);

    await click(button(dom, `Move ${names[0]} right`));
    expect(headers(dom)).toEqual([names[1], names[0], ...names.slice(2)]);
  });

  it("moves the body cells with their header", async () => {
    const dom = await reorderable("always");
    const firstRow = () =>
      [...(dom.querySelector("tbody tr")?.querySelectorAll("th, td") ?? [])].map((cell) =>
        cell.textContent?.trim(),
      );
    expect(firstRow()).toEqual(["Vinny", "Engineer", "3"]);

    await click(button(dom, "Move Name right"));
    expect(firstRow()).toEqual(["Engineer", "Vinny", "3"]);
    await click(button(dom, "Move Seats left"));
    expect(firstRow()).toEqual(["Engineer", "3", "Vinny"]);
  });

  it("in toggle mode, offers moving only inside reorder mode", async () => {
    const dom = await reorderable("toggle");
    const first = COLUMNS[0]!.header as string;
    expect(button(dom, `Move ${first} right`)).toBeNull();
    expect(dom.querySelector('.data-table__head-inner[draggable="true"]')).toBeNull();

    await click(button(dom, "Reorder columns"));
    expect(button(dom, `Move ${first} right`)).not.toBeNull();
    expect(dom.querySelectorAll('.data-table__head-inner[draggable="true"]')).toHaveLength(COLUMNS.length);

    await click(button(dom, "Done reordering columns"));
    expect(button(dom, `Move ${first} right`)).toBeNull();
  });

  it("leaves the table's own columns where they are", async () => {
    const dom = await reorderable("always", { selection: "multiple" });
    const select = dom.querySelector("th.data-table__select-cell");
    expect(select?.querySelector('[draggable="true"]')).toBeNull();
    expect(select?.querySelector(".data-table__move")).toBeNull();
    expect(button(dom, `Move ${COLUMNS[0]!.header as string} left`)?.disabled).toBe(true);
  });

  it("moves the focused header's column with Alt+Arrow, and focus goes with it", async () => {
    const dom = await reorderable("always", { selection: "multiple" });
    const names = COLUMNS.map((column) => column.header as string);
    // Column 0 is the checkbox column; 1 is the first data column.
    const first = dom.querySelector<HTMLElement>('[data-cell="-1:1"]');
    first?.focus();
    await nextTick();
    first?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true }),
    );
    await nextTick();
    await nextTick();
    expect(headers(dom)).toEqual([names[1], names[0], ...names.slice(2)]);
    expect(dom.querySelector('[data-cell][tabindex="0"]')?.getAttribute("data-cell")).toBe("-1:2");
  });
});

/**
 * The settings button's drawer. Mirrors React's "column settings drawer"; the
 * pointer drag and "Auto" need layout and are checked in a browser.
 */
describe("column settings drawer", () => {
  async function settings(extra: Record<string, unknown> = {}) {
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns: COLUMNS,
          data: DATA,
          getRowId: (row: Row) => row.id,
          hideableColumns: true,
          ...extra,
        }),
    });
    app.mount(container);
    await nextTick();
    return container;
  }
  const headers = (dom: HTMLElement) =>
    [...dom.querySelectorAll("thead th")]
      .map((cell) => cell.textContent?.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  const trigger = (dom: HTMLElement) =>
    dom.querySelector<HTMLButtonElement>('.data-table__toolbar button[aria-label="Columns"]')!;
  const panel = (dom: HTMLElement) => dom.querySelector<HTMLElement>(".data-table__settings")!;
  const button = (dom: HTMLElement, label: string) =>
    panel(dom).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const click = async (element: HTMLElement | null) => {
    element?.click();
    await nextTick();
    await nextTick();
  };
  const footerButton = (dom: HTMLElement, text: string) =>
    [...panel(dom).querySelectorAll<HTMLButtonElement>(".data-table__settings-footer button")].find(
      (element) => element.textContent?.trim() === text,
    ) ?? null;
  const widthField = (dom: HTMLElement, label: string) =>
    panel(dom).querySelector<HTMLInputElement>(`input[aria-label="${label} width in pixels"]`);
  const order = (dom: HTMLElement) =>
    [...panel(dom).querySelectorAll(".data-table__settings-item")].map((item) =>
      item.getAttribute("data-column-id"),
    );

  it("opens inside the table, from a button that says it controls it", async () => {
    const dom = await settings();
    const drawer = panel(dom);
    expect(drawer.closest(".data-table")).not.toBeNull();
    expect(drawer.hidden).toBe(true);
    expect(trigger(dom).getAttribute("aria-controls")).toBe(drawer.id);
    await click(trigger(dom));
    expect(drawer.hidden).toBe(false);
    expect(trigger(dom).getAttribute("aria-expanded")).toBe("true");

    await press(drawer, "Escape");
    expect(drawer.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger(dom));
  });

  it("moves a column with Up and Down on its grip, including a hidden one", async () => {
    const dom = await settings({ reorderable: "toggle", defaultColumnVisibility: { role: false } });
    await click(trigger(dom));
    await press(button(dom, "Move Role"), "ArrowUp");
    expect(order(dom)).toEqual(["role", "name", "seats"]);
    expect(panel(dom).querySelector('[role="status"]')?.textContent?.trim()).toBe(
      "Role, position 1 of 3",
    );
    await press(button(dom, "Move Seats"), "ArrowUp");
    expect(headers(dom)).toEqual(["Seats", "Name"]);
  });

  it("widens a column, and Save closes the drawer keeping it", async () => {
    const dom = await settings({ resizable: true });
    await click(trigger(dom));
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    const before = width();
    await click(button(dom, "Make Name wider"));
    expect(width()).not.toBe(before);
    const widened = width();
    await click(footerButton(dom, "Save"));
    expect(panel(dom).hidden).toBe(true);
    expect(document.activeElement).toBe(trigger(dom));
    expect(width()).toBe(widened);
  });

  it("takes a typed width on Enter or change, and puts the old one back for text that is not one", async () => {
    const dom = await settings({ resizable: true });
    await click(trigger(dom));
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    const field = widthField(dom, "Name")!;
    field.value = "300";
    await press(field, "Enter");
    expect(width()).toBe("300px");
    field.value = "250";
    field.dispatchEvent(new Event("change", { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(width()).toBe("250px");
    field.value = "wide";
    await press(field, "Enter");
    expect(width()).toBe("250px");
    expect(widthField(dom, "Name")?.value).toBe("250");
  });

  it("resets order and widths, and visibility to the table's defaults rather than to all", async () => {
    const dom = await settings({
      reorderable: true,
      resizable: true,
      defaultColumnVisibility: { role: false },
    });
    await click(trigger(dom));
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    const before = width();
    await press(button(dom, "Move Seats"), "ArrowUp");
    await press(button(dom, "Move Seats"), "ArrowUp");
    await click(button(dom, "Make Name wider"));
    expect(headers(dom)).toEqual(["Seats", "Name"]);
    await click(footerButton(dom, "Reset"));
    expect(headers(dom)).toEqual(["Name", "Seats"]);
    expect(width()).toBe(before);
    expect(panel(dom).querySelector('[role="status"]')?.textContent?.trim()).toBe(
      "Columns reset to their defaults",
    );
    expect(panel(dom).hidden).toBe(false);
  });

  it("offers grips and widths only when the table allows them, and always Reset and Save", async () => {
    const dom = await settings();
    expect(panel(dom).querySelector(".data-table__settings-grip")).toBeNull();
    expect(panel(dom).querySelector(".data-table__settings-width")).toBeNull();
    expect(
      [...panel(dom).querySelectorAll(".data-table__settings-footer button")].map((b) =>
        b.textContent?.trim(),
      ),
    ).toEqual(["Reset", "Save"]);
  });

  it("is visibility only in card mode", async () => {
    const dom = await settings({ reorderable: true, resizable: true, responsive: { mode: "cards" } });
    expect(panel(dom).querySelector(".data-table__settings-grip")).toBeNull();
    expect(panel(dom).querySelector(".data-table__settings-width")).toBeNull();
    expect(panel(dom).querySelector('.data-table__settings-item[data-column-id="role"]')).not.toBeNull();
  });
});

describe("horizontal scroll buttons", () => {
  it("stay rendered but hidden while nothing is off the edge, so they can animate out", async () => {
    const dom = await withBulk();
    const pair = dom.querySelector<HTMLElement>(".data-table__scroll-buttons");
    expect(pair).not.toBeNull();
    expect(pair?.hidden).toBe(true);
  });
});

/**
 * `meta.date`: US-formatted strings in, the column's own format out, sorted as
 * dates. Mirrors React's "date columns".
 */
describe("date columns", () => {
  it("shows each date in the column's format, sorted as dates rather than strings", async () => {
    const parseUs = (value: unknown) => {
      const [m, d, y] = String(value).split("/").map(Number);
      return y && m && d ? new Date(y, m - 1, d) : null;
    };
    const dmy = (date: Date) => `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Hires",
          data: [
            { id: "a", name: "Vinny", joined: "2/1/2026" },
            { id: "b", name: "Tony", joined: "11/10/2025" },
            { id: "c", name: "Carmela", joined: "12/31/2025" },
          ],
          columns: [
            { accessorKey: "name", header: "Name", meta: { primary: true } },
            { accessorKey: "joined", header: "Joined", meta: { date: { parse: parseUs, format: dmy } } },
          ],
          getRowId: (row: { id: string }) => row.id,
          defaultSorting: [{ id: "joined", desc: false }],
        }),
    });
    app.mount(container);
    await nextTick();
    const joined = [...container.querySelectorAll("tbody tr")].map((row) =>
      row.lastElementChild?.textContent?.trim(),
    );
    expect(joined).toEqual(["10.11.2025", "31.12.2025", "1.2.2026"]);
  });
});

/**
 * How many rows are selected, and the offer to reach the ones off screen, sit
 * under the rows rather than in the toolbar. Mirrors React's "the selection
 * footer".
 */
describe("the selection footer", () => {
  async function paged() {
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns: COLUMNS,
          data: DATA,
          getRowId: (row: Row) => row.id,
          selection: "multiple",
          paginated: true,
          pageSize: 2,
        }),
    });
    app.mount(container);
    await nextTick();
    return container;
  }
  async function shiftDown(element: Element | null) {
    element?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", shiftKey: true, bubbles: true }),
    );
    await nextTick();
    await nextTick();
  }
  const footer = (dom: HTMLElement) => dom.querySelector(".data-table__selection-footer");

  it("is absent while nothing is selected", async () => {
    const dom = await paged();
    expect(footer(dom)).toBeNull();
  });

  it("rides inside the viewport, after the table, and holds the count", async () => {
    const dom = await paged();
    await press(dom.querySelector('[data-cell="0:1"]'), " ");

    expect(footer(dom)?.parentElement?.classList.contains("data-table__viewport")).toBe(true);
    expect(footer(dom)?.previousElementSibling?.tagName).toBe("TABLE");
    expect(footer(dom)?.querySelector(".data-table__selection-count")?.textContent?.trim()).toBe(
      "1 row selected",
    );
    expect(dom.querySelectorAll(".data-table__selection-count")).toHaveLength(1);
    expect(footer(dom)?.querySelector("button")).toBeNull();
  });

  it("offers the hidden rows as a real button once the page is fully selected", async () => {
    const dom = await paged();
    const cell = dom.querySelector('[data-cell="0:1"]');
    await press(cell, " ");
    await shiftDown(cell);

    const offer = footer(dom)?.querySelector("button");
    expect(offer?.classList.contains("btn")).toBe(true);
    expect(offer?.textContent?.trim()).toBe("Select 1 hidden row");

    offer?.click();
    await nextTick();
    await nextTick();
    expect(footer(dom)?.querySelector(".data-table__selection-count")?.textContent?.trim()).toBe(
      "3 rows selected",
    );
    expect(footer(dom)?.querySelector("button")).toBeNull();
  });
});

describe("inline editing", () => {
  async function editable() {
    const container = document.createElement("div");
    document.body.append(container);
    const columns: TableColumn<Row>[] = [
      { accessorKey: "name", header: "Name", meta: { primary: true } },
      {
        accessorKey: "seats",
        header: "Seats",
        meta: {
          edit: {
            render: ({ value, setValue }) =>
              h("input", {
                "aria-label": "Seats",
                value: String(value ?? ""),
                onInput: (event: Event) =>
                  setValue(Number((event.target as HTMLInputElement).value)),
              }),
          },
        },
      },
    ];
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns,
          data: DATA,
          getRowId: (row: Row) => row.id,
          onEdit: () => {},
        }),
    });
    app.mount(container);
    await nextTick();
    return container;
  }

  it("marks the editable column's header, and only that one", async () => {
    const dom = await editable();
    const seats = dom.querySelector('thead th[data-column-id="seats"]');
    expect(seats?.classList.contains("data-table__head-cell--editable")).toBe(true);
    expect(seats?.querySelector(".data-table__edit-icon")).not.toBeNull();
    expect(seats?.textContent).toContain(", editable");
    expect(dom.querySelectorAll("thead .data-table__edit-icon")).toHaveLength(1);
    expect(
      dom.querySelector('[data-cell="0:1"]')?.classList.contains("data-table__cell--editable"),
    ).toBe(true);
    expect(
      dom.querySelector('[data-cell="0:0"]')?.classList.contains("data-table__cell--editable"),
    ).toBe(false);
  });

  it("opens with one click, and a click inside the editor keeps the draft", async () => {
    const dom = await editable();
    dom.querySelector<HTMLElement>('[data-cell="0:1"]')?.click();
    await nextTick();
    await nextTick();

    const input = dom.querySelector<HTMLInputElement>(".data-table__editor input");
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);

    input!.value = "9";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    input!.click();
    await nextTick();
    expect(dom.querySelector<HTMLInputElement>(".data-table__editor input")?.value).toBe("9");
  });
});

/**
 * Card mode is the phone layout, mirroring React's "card mode" suite. Sort and
 * filter open sheets from labelled buttons that count what is applied, the
 * chips row goes away, and each card puts its controls in the top-right
 * corner, checkbox last.
 */
describe("card mode", () => {
  async function cards(props: Record<string, unknown> = {}) {
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns: COLUMNS,
          data: DATA,
          getRowId: (row: Row) => row.id,
          selection: "multiple",
          responsive: { mode: "cards" },
          defaultSorting: [{ id: "name", desc: false }],
          rowActions: [{ id: "edit", label: "Edit", onRun: () => {} }],
          ...props,
        }),
    });
    app.mount(container);
    await nextTick();
    await nextTick();
    return container;
  }
  const button = (dom: HTMLElement, name: RegExp) =>
    [...dom.querySelectorAll<HTMLButtonElement>(".data-table__toolbar button")].find((b) =>
      name.test(b.textContent?.trim() ?? ""),
    );
  const ENGINEERS: TableFilterInput[] = [
    { columnId: "role", operator: "is-any-of", values: ["Engineer"] },
  ];

  it("swaps the sort and filter menus for sheet buttons, counted by badges", async () => {
    const dom = await cards({ defaultFilters: ENGINEERS });
    const filter = button(dom, /^Filter/);
    const sort = button(dom, /^Sort/);
    expect(filter?.querySelector(".data-table__badge")?.textContent).toBe("1");
    expect(filter?.textContent).toContain(", 1 applied");
    expect(sort?.querySelector(".data-table__badge")?.textContent).toBe("1");
    // The desktop funnel is gone.
    expect(dom.querySelector('.data-table__toolbar [aria-label="Add filter"]')).toBeNull();
  });

  it("shows no badge while nothing is applied", async () => {
    const dom = await cards({ selection: "none", defaultSorting: [], rowActions: [] });
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")).toBeNull();
  });

  it("keeps filters out of the chips row, which the sheet replaces", async () => {
    const dom = await cards({ defaultFilters: ENGINEERS });
    expect(dom.querySelector(".data-table__subbar")).toBeNull();
    expect(dom.querySelector(".data-table__filter-chip")).toBeNull();
  });

  it("counts only complete conditions on the badge", async () => {
    // A condition with no value is a draft: kept, never applied, never counted.
    const dom = await cards({
      defaultFilters: [{ columnId: "role", operator: "is-any-of", values: [] }],
      defaultSorting: [],
    });
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")).toBeNull();
  });

  it("opens one accordion section per field, seeds drafts, and drops them on close", async () => {
    const dom = await cards({ defaultFilters: ENGINEERS, defaultSorting: [] });
    button(dom, /^Filter/)?.click();
    for (let i = 0; i < 6; i++) await nextTick();

    // Both sheets stay mounted while closed; the filter one is the open one.
    const OPEN = '.data-table__sheet[data-state="open"]';
    const sheet = document.querySelector(OPEN);
    expect(sheet).not.toBeNull();
    // No field picker and no add button: every field is already a section.
    expect(sheet?.querySelector('[aria-label="Add filter"]')).toBeNull();
    expect(sheet?.querySelectorAll(".accordion__item")).toHaveLength(1);
    expect(sheet?.querySelector(".data-table__sheet-section-summary")?.textContent).toBe(
      "is any of Engineer",
    );
    // The applied condition has a clear button; it is the only condition.
    expect(sheet?.querySelectorAll(".data-table__sheet-filter")).toHaveLength(1);
    expect(sheet?.querySelector('[aria-label^="Clear filter:"]')).not.toBeNull();

    // Clearing it re-seeds an empty draft, so the section keeps an editor…
    sheet?.querySelector<HTMLButtonElement>('[aria-label^="Clear filter:"]')?.click();
    for (let i = 0; i < 4; i++) await nextTick();
    expect(document.querySelectorAll(`${OPEN} .data-table__sheet-filter`)).toHaveLength(1);
    expect(document.querySelector(`${OPEN} [aria-label^="Clear filter:"]`)).toBeNull();
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")).toBeNull();

    // …and closing drops the draft nobody filled in. The sheet stays mounted
    // while closed, so an undropped draft would still render its editor here.
    const sheetEl = document.querySelector(OPEN);
    [...(sheetEl?.querySelectorAll<HTMLButtonElement>("button") ?? [])]
      .find((b) => b.textContent?.trim() === "Done")
      ?.click();
    for (let i = 0; i < 6; i++) await nextTick();
    expect(sheetEl?.getAttribute("data-state")).toBe("closed");
    expect(sheetEl?.querySelectorAll(".data-table__sheet-filter")).toHaveLength(0);
  });

  it("puts the row actions and then the checkbox at the card's top-right", async () => {
    const dom = await cards();
    const header = dom.querySelector(".data-table__card-header");
    const children = [...(header?.children ?? [])];
    expect(children[0]?.classList.contains("data-table__card-title")).toBe(true);
    const controls = header?.querySelector(".data-table__card-controls");
    expect(controls).toBe(children[children.length - 1]);
    const last = controls?.lastElementChild;
    expect(last?.querySelector('input[type="checkbox"]') ?? last).not.toBeNull();
    expect(last?.querySelector('[aria-label^="Actions for"]')).toBeNull();
    expect(controls?.querySelector('[aria-label^="Actions for"]')).not.toBeNull();
  });
});

describe("virtualization needs a cap (#282)", () => {
  const MANY: Row[] = Array.from({ length: 200 }, (_, i) => ({
    id: `r${i}`,
    name: `Person ${i}`,
    role: i % 2 ? "Admin" : "Engineer",
    seats: i,
  }));
  const bodyRows = (dom: HTMLElement) =>
    dom.querySelectorAll("tbody tr:not(.data-table__spacer)").length;

  async function mount(props: Record<string, unknown>) {
    const container = document.createElement("div");
    document.body.append(container);
    app = createApp({
      render: () =>
        h(DataTable as never, {
          label: "Team",
          columns: COLUMNS,
          data: MANY,
          getRowId: (row: Row) => row.id,
          ...props,
        }),
    });
    app.mount(container);
    await nextTick();
    await nextTick();
    return container;
  }

  it("renders every row of an uncapped table, with no spacers", async () => {
    const dom = await mount({});
    expect(bodyRows(dom)).toBe(200);
    expect(dom.querySelector(".data-table__spacer")).toBeNull();
  });

  it("virtualizes once the table has a maxHeight", async () => {
    const dom = await mount({ maxHeight: 320 });
    expect(bodyRows(dom)).toBeLessThan(200);
  });

  it("warns when `virtual` is asked for with no cap, and not by default", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const capWarnings = () => warn.mock.calls.filter(([m]) => String(m).includes("`virtual`"));
    try {
      await mount({});
      expect(capWarnings()).toHaveLength(0);
      app?.unmount();
      await mount({ virtual: true });
      expect(capWarnings()).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  });
});
