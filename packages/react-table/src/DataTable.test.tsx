// @vitest-environment jsdom
/**
 * The markup contract, asserted where it is actually produced.
 *
 * Core's own tests cover the behaviours as pure functions; these cover the half
 * that only exists once something has rendered — that the table is a real
 * `<table>` with a caption and a row header, that `aria-rowindex` reports the
 * position in the dataset rather than in the rendered window, and that the
 * states replace the body rather than the table.
 */
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { registerIconSet } from "@ui-organized/react";
import { DataTable } from "./DataTable/index.js";
import { Table, TableBody, TableHeader, TableViewport } from "./components/Table/index.js";
import { TableProvider } from "./core/TableContext.js";
import { useDataTable } from "./core/useDataTable.js";
import type { DataTableApi, TableColumn, TableFilterInput } from "./core/types.js";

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

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // A stub set, so the sort icons resolve. Without one every render prints the
  // library's (correct, and here irrelevant) "no icon set registered" warning,
  // and the real failures get lost in it. lucide-react is not a dependency of
  // this package and should not become one just to run a test.
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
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

function render(element: React.ReactElement) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => {
    root.render(element);
  });
  return container;
}

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("DataTable markup", () => {
  it("renders a real table with a caption as its accessible name", () => {
    const dom = render(
      <DataTable<Row>
        label="Team members"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
      />,
    );
    const table = dom.querySelector("table");
    expect(table).not.toBeNull();
    const caption = table?.querySelector("caption");
    expect(caption?.textContent).toBe("Team members");
    // Hidden visually, present for assistive tech — never `display: none`.
    expect(caption?.className).toContain("data-table__caption--hidden");
    expect(caption).toBe(table?.firstElementChild);
  });

  it("gives every column an explicit <col> width, so rows cannot jitter", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={DATA} getRowId={(row) => row.id} />,
    );
    const cols = dom.querySelectorAll("colgroup col");
    expect(cols).toHaveLength(COLUMNS.length);
    expect((cols[0] as HTMLElement).style.width).not.toBe("");
    expect((dom.querySelector("table") as HTMLElement).style.tableLayout).toBe("fixed");
  });

  it("reports the dataset position, not the rendered position", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={DATA} getRowId={(row) => row.id} />,
    );
    const table = dom.querySelector("table");
    expect(table?.getAttribute("aria-rowcount")).toBe("4"); // 3 rows + the header
    const rows = [...dom.querySelectorAll("tbody tr")];
    expect(rows.map((row) => row.getAttribute("aria-rowindex"))).toEqual(["2", "3", "4"]);
    expect(dom.querySelector("thead tr")?.getAttribute("aria-rowindex")).toBe("1");
  });

  it("makes the identifying column a row header", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={DATA} getRowId={(row) => row.id} />,
    );
    const first = dom.querySelector("tbody tr");
    const header = first?.querySelector("th");
    expect(header?.getAttribute("scope")).toBe("row");
    expect(header?.textContent).toBe("Vinny");
  });

  it("is a plain table until something in it is operable", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={DATA} getRowId={(row) => row.id} />,
    );
    const table = dom.querySelector("table");
    expect(table?.getAttribute("role")).toBeNull();
    // The scroll container has to be reachable by keyboard when nothing inside
    // it is, which is both an axe rule and a real problem.
    const viewport = dom.querySelector(".data-table__viewport");
    expect(viewport?.getAttribute("role")).toBe("region");
    expect(viewport?.getAttribute("tabindex")).toBe("0");
    expect(viewport?.getAttribute("aria-label")).toBe("Team");
  });

  it("becomes a grid, with no aria-selected on a plain table, once rows are selectable", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
      />,
    );
    const table = dom.querySelector("table");
    expect(table?.getAttribute("role")).toBe("grid");
    expect(table?.getAttribute("aria-multiselectable")).toBe("true");
    expect(dom.querySelector("tbody tr")?.getAttribute("aria-selected")).toBe("false");
    // Exactly one tab stop in the grid: the roving cursor.
    const tabbable = [...dom.querySelectorAll("[data-cell]")].filter(
      (cell) => cell.getAttribute("tabindex") === "0",
    );
    expect(tabbable).toHaveLength(1);
  });

  it("marks the two system columns, so a cell holding a control opts out of truncation", () => {
    // Every other cell truncates with `text-overflow: ellipsis`, which paints a
    // "…" beside a control whose inline box overflows the column by a pixel —
    // and a "…" next to a row's action menu reads as data that was cut off.
    // The stylesheet opts these two out; it can only do that if they are marked.
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
        rowActions={[{ id: "edit", label: "Edit", onRun: () => {} }]}
      />,
    );
    const row = dom.querySelector("tbody tr");
    expect(row?.querySelector(".data-table__select-cell")).not.toBeNull();
    expect(row?.querySelector(".data-table__actions-cell")).not.toBeNull();
    // The header cells too: the select-all checkbox sits in one of them.
    const head = dom.querySelector("thead tr");
    expect(head?.querySelector(".data-table__select-cell")).not.toBeNull();
    expect(head?.querySelector(".data-table__actions-cell")).not.toBeNull();
  });

  it("marks a sortable header with aria-sort and never with a lie", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={DATA} getRowId={(row) => row.id} />,
    );
    const [name] = [...dom.querySelectorAll("thead th")];
    expect(name?.getAttribute("aria-sort")).toBe("none");

    act(() => {
      name?.querySelector("button")?.click();
    });
    expect(dom.querySelector("thead th")?.getAttribute("aria-sort")).toBe("ascending");
    expect([...dom.querySelectorAll("tbody th")].map((cell) => cell.textContent)).toEqual([
      "Carmela",
      "Tony",
      "Vinny",
    ]);
  });

  it("replaces the body — not the table — when there is nothing to show", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={[]}
        getRowId={(row) => row.id}
        empty={{ title: "No members yet" }}
      />,
    );
    expect(dom.querySelector("thead")).not.toBeNull();
    expect(dom.querySelector(".empty-state__title")?.textContent).toBe("No members yet");
  });

  it("announces a load failure rather than leaving an empty table", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={[]}
        getRowId={(row) => row.id}
        error="Nope"
      />,
    );
    expect(dom.querySelector('[role="alert"]')?.textContent).toContain("Nope");
  });

  it("gives every selectable row a named checkbox", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
      />,
    );
    const boxes = [...dom.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')];
    expect(boxes).toHaveLength(DATA.length);
    // The identifying column is what makes one row's checkbox distinguishable
    // from another's in a screen reader's forms list.
    expect(boxes.map((box) => box.getAttribute("aria-label"))).toEqual([
      "Select Vinny",
      "Select Tony",
      "Select Carmela",
    ]);
  });

  it("selects with Space and moves the roving cursor with the arrows", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
      />,
    );
    const cell = dom.querySelector<HTMLElement>('[data-cell="0:1"]');

    act(() => {
      press(cell, " ");
    });
    expect(dom.querySelector("tbody tr")?.getAttribute("aria-selected")).toBe("true");
    expect(dom.querySelector(".data-table__selection-count")?.textContent).toBe("1 row selected");

    act(() => {
      press(cell, "ArrowDown");
    });
    expect(focusedCell(dom)).toBe("1:0");

    // ArrowUp out of the first row reaches the header, which is where sorting
    // lives for a keyboard user. One act() per key: the handler closes over the
    // cursor from its own render, so two keys in one batch both act on the
    // pre-batch cursor.
    act(() => press(cell, "ArrowUp"));
    act(() => press(cell, "ArrowUp"));
    expect(focusedCell(dom)).toBe("-1:0");
  });

  it("extends a selection range with Shift+Arrow", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
      />,
    );
    const cell = dom.querySelector<HTMLElement>('[data-cell="0:1"]');
    act(() => press(cell, " "));
    act(() => press(cell, "ArrowDown", { shiftKey: true }));
    expect(dom.querySelector(".data-table__selection-count")?.textContent).toBe("2 rows selected");
  });
});

describe("inline editing", () => {
  function Editable() {
    const [rows, setRows] = useState(DATA);
    const columns: TableColumn<Row>[] = [
      { accessorKey: "name", header: "Name", meta: { primary: true } },
      {
        accessorKey: "seats",
        header: "Seats",
        meta: {
          edit: {
            render: ({ value, setValue }) => (
              <input
                aria-label="Seats"
                value={String(value ?? "")}
                onChange={(event) => setValue(Number(event.target.value))}
              />
            ),
            validate: (value) =>
              typeof value === "number" && value > 0 ? null : "Seats must be at least 1",
          },
        },
      },
    ];
    return (
      <DataTable<Row>
        label="Team"
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        onEdit={({ rowId, value }) =>
          setRows((previous) =>
            previous.map((row) => (row.id === rowId ? { ...row, seats: Number(value) } : row)),
          )
        }
      />
    );
  }

  /** React's controlled-input setter, so the change event carries the value. */
  function typeInto(input: HTMLInputElement, value: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  it("opens on Enter, puts focus in the editor, and commits", async () => {
    const dom = render(<Editable />);
    const cell = dom.querySelector<HTMLElement>('[data-cell="0:1"]');

    act(() => cell?.focus());
    act(() => press(cell, "Enter"));

    const input = dom.querySelector<HTMLInputElement>(".data-table__editor input");
    expect(input).not.toBeNull();
    // Focus is the package's job: most library controls do not forward a ref to
    // their inner input, so a consumer cannot reliably do this themselves.
    expect(document.activeElement).toBe(input);

    act(() => typeInto(input!, "42"));
    await act(async () => {
      press(input, "Enter");
      await Promise.resolve();
    });

    expect(dom.querySelectorAll(".data-table__editor")).toHaveLength(0);
    expect(dom.querySelector('[data-cell="0:1"]')?.textContent).toBe("42");
  });

  it("blocks a commit that fails validation and says why", async () => {
    const dom = render(<Editable />);
    const cell = dom.querySelector<HTMLElement>('[data-cell="0:1"]');

    act(() => cell?.focus());
    act(() => press(cell, "Enter"));
    const input = dom.querySelector<HTMLInputElement>(".data-table__editor input");

    act(() => typeInto(input!, "0"));
    await act(async () => {
      press(input, "Enter");
      await Promise.resolve();
    });

    // Still open, marked invalid, and the row is untouched.
    expect(dom.querySelectorAll(".data-table__editor")).toHaveLength(1);
    expect(dom.querySelector('[data-cell="0:1"]')?.getAttribute("aria-invalid")).toBe("true");
  });

  it("discards the draft on Escape", async () => {
    const dom = render(<Editable />);
    const cell = dom.querySelector<HTMLElement>('[data-cell="0:1"]');

    act(() => cell?.focus());
    act(() => press(cell, "Enter"));
    const input = dom.querySelector<HTMLInputElement>(".data-table__editor input");
    act(() => typeInto(input!, "99"));
    act(() => press(input, "Escape"));

    expect(dom.querySelectorAll(".data-table__editor")).toHaveLength(0);
    expect(dom.querySelector('[data-cell="0:1"]')?.textContent).toBe("3");
  });

  it("marks the editable column's header, and only that one", () => {
    const dom = render(<Editable />);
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

  it("opens with one click, and a click inside the editor keeps the draft", () => {
    const dom = render(<Editable />);
    const cell = dom.querySelector<HTMLElement>('[data-cell="0:1"]');

    act(() => cell?.click());
    const input = dom.querySelector<HTMLInputElement>(".data-table__editor input");
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);

    act(() => typeInto(input!, "9"));
    act(() => input?.click());
    expect(dom.querySelector<HTMLInputElement>(".data-table__editor input")?.value).toBe("9");
  });
});

describe("filters", () => {
  const FILTERABLE: TableColumn<Row>[] = [
    { accessorKey: "name", header: "Name", meta: { primary: true, filter: true } },
    { accessorKey: "role", header: "Role", meta: { filter: { type: "enum" } } },
    { accessorKey: "seats", header: "Seats", meta: { align: "end", filter: true } },
    { accessorKey: "email", header: "Email" },
  ];

  const withFilters = (defaultFilters?: TableFilterInput[]) =>
    render(
      <DataTable<Row>
        label="Team"
        columns={FILTERABLE}
        data={DATA}
        getRowId={(row) => row.id}
        defaultFilters={defaultFilters}
      />,
    );

  /**
   * The bar is a summary of applied filters, so with none applied there is
   * nothing to summarise. An always-present, usually-empty row of chrome is
   * what teaches people to stop looking at it.
   */
  it("renders no filter bar until something is filtered", () => {
    const dom = withFilters();
    expect(dom.querySelector(".data-table__filters")).toBeNull();
    // The way in is the header's icon-only funnel, which is always there.
    expect(dom.querySelector('button[aria-label="Add filter"]')).not.toBeNull();
  });

  /**
   * The chip is segmented, and every relation is spelled — the glyphs are gone,
   * so the words are the only thing carrying "is any of" for anyone.
   */
  it("renders field, operator and value as three segments", () => {
    const dom = withFilters([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    const chip = dom.querySelector(".data-table__filter-chip");
    const segments = [...(chip?.querySelectorAll(":scope > .chip__segment") ?? [])];
    expect(segments.map((segment) => segment.textContent)).toEqual([
      "Role",
      "is any of",
      "Engineer",
    ]);
    expect(chip?.querySelector("svg")).toBeNull();
    expect(chip?.getAttribute("aria-label")).toBe("Filter: Role is any of Engineer");
  });

  it("spells the per-type label", () => {
    const dom = withFilters([{ columnId: "seats", operator: "gte", values: [2] }]);
    const chip = dom.querySelector(".data-table__filter-chip");
    expect(chip?.querySelector(".chip__segment--operator")?.textContent).toBe("is at least");
  });

  it("drops the value segment for an operator that takes none", () => {
    const dom = withFilters([{ columnId: "name", operator: "is-empty", values: [] }]);
    const chip = dom.querySelector(".data-table__filter-chip");
    expect(chip?.querySelectorAll(".chip__segment")).toHaveLength(2);
    expect(chip?.querySelector(".chip__segment--value")).toBeNull();
  });

  it("applies the condition to the rows", () => {
    const dom = withFilters([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    expect([...dom.querySelectorAll("tbody th")].map((cell) => cell.textContent)).toEqual([
      "Vinny",
      "Carmela",
    ]);
  });

  /**
   * The guard for axe's `nested-interactive`, as a unit test — feedback in
   * milliseconds rather than after a full browser run. Each segment opens its
   * own menu, so the chip is three buttons, and they must be siblings.
   */
  it("never nests a button inside a button", () => {
    const dom = withFilters([{ columnId: "name", operator: "contains", values: ["a"] }]);
    expect(dom.querySelectorAll("button button")).toHaveLength(0);
    const segments = dom.querySelectorAll(".data-table__filter-chip > button.chip__segment");
    expect(segments).toHaveLength(3);
    expect([...segments].every((segment) => segment.getAttribute("aria-haspopup"))).toBe(true);
  });

  it("shows an incomplete condition without letting it filter", () => {
    const dom = withFilters([{ columnId: "name", operator: "contains", values: [] }]);
    expect(dom.querySelector(".data-table__filter-chip.chip--incomplete")).not.toBeNull();
    // Every row survives: adding a filter must never blank the table.
    expect(dom.querySelectorAll("tbody tr")).toHaveLength(DATA.length);
  });

  it("ANDs two conditions on the same column into a window", () => {
    // Vinny 3, Tony 1, Carmela 7 — only Vinny falls inside.
    const dom = withFilters([
      { columnId: "seats", operator: "gte", values: [2] },
      { columnId: "seats", operator: "lte", values: [5] },
    ]);
    expect(dom.querySelectorAll(".data-table__filter-chip")).toHaveLength(2);
    expect([...dom.querySelectorAll("tbody th")].map((cell) => cell.textContent)).toEqual(["Vinny"]);
  });
});

/**
 * While rows are selected, the bulk actions take the place of the toolbar's
 * own controls: deciding what to do with the selection comes before sorting or
 * filtering further. Asserted structurally — which element holds what — because
 * that is the part a stylesheet cannot recover from.
 */
describe("the selection's bulk actions", () => {
  const withBulk = (defaultFilters?: TableFilterInput[]) =>
    render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
        defaultFilters={defaultFilters}
        bulkActions={[{ id: "export", label: "Export", onRun: () => {} }]}
      />,
    );
  const toolbar = (dom: HTMLElement) => dom.querySelector(".data-table__toolbar");

  it("are absent, and the sub-bar too, while nothing is filtered or selected", () => {
    const dom = withBulk();
    expect(dom.querySelector(".data-table__selection-bar")).toBeNull();
    expect(dom.querySelector(".data-table__subbar")).toBeNull();
    expect(toolbar(dom)?.querySelector('[aria-label="Add filter"]')).not.toBeNull();
  });

  it("replace the sort, filter and table actions in the toolbar row", () => {
    const dom = withBulk();
    act(() => press(dom.querySelector('[data-cell="0:1"]'), " "));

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

  it("keep the export menu, whose selected-rows items act on the selection", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
        exportable
        bulkActions={[{ id: "archive", label: "Archive", onRun: () => {} }]}
      />,
    );
    act(() => press(dom.querySelector('[data-cell="0:1"]'), " "));
    expect(toolbar(dom)?.querySelector(".data-table__selection-bar")).not.toBeNull();
    expect(toolbar(dom)?.querySelector('[aria-label="Export"]')).not.toBeNull();
  });

  it("leave the filter chips on the line below", () => {
    const dom = withBulk([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    act(() => press(dom.querySelector('[data-cell="0:1"]'), " "));

    const subbar = dom.querySelector(".data-table__subbar");
    expect(subbar?.querySelector(".data-table__filters")).not.toBeNull();
    expect(subbar?.querySelector(".data-table__selection-bar")).toBeNull();
  });
});

/**
 * Column reordering: header move buttons, a toolbar-switched mode, and
 * Alt+Arrow on a focused header. Dragging is native drag and drop, which jsdom
 * does not implement; it is checked in a browser.
 */
describe("column reordering", () => {
  const headers = (dom: HTMLElement) =>
    [...dom.querySelectorAll("thead th")].map((cell) => cell.textContent?.replace(/\s+/g, " ").trim());
  const firstRow = (dom: HTMLElement) =>
    [...(dom.querySelector("tbody tr")?.querySelectorAll("th, td") ?? [])].map((cell) =>
      cell.textContent?.trim(),
    );
  const reorderable = (setting: "always" | "toggle", extra: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) =>
    render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        reorderable={setting}
        {...extra}
      />,
    );
  const button = (dom: HTMLElement, label: string) =>
    dom.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

  it("moves a column one place with its header buttons, disabled at the ends", () => {
    const dom = reorderable("always");
    expect(headers(dom)).toEqual(["Name", "Role", "Seats"]);
    expect(button(dom, "Move Name left")?.disabled).toBe(true);
    expect(button(dom, "Move Seats right")?.disabled).toBe(true);

    act(() => button(dom, "Move Name right")?.click());
    expect(headers(dom)).toEqual(["Role", "Name", "Seats"]);
    act(() => button(dom, "Move Seats left")?.click());
    expect(headers(dom)).toEqual(["Role", "Seats", "Name"]);
  });

  it("moves the body cells with their header", () => {
    // The rows are memoized on row identity, and a reorder changes no row: the
    // headers moved while every body cell stayed put.
    const dom = reorderable("always");
    expect(firstRow(dom)).toEqual(["Vinny", "Engineer", "3"]);

    act(() => button(dom, "Move Name right")?.click());
    expect(firstRow(dom)).toEqual(["Engineer", "Vinny", "3"]);
    act(() => button(dom, "Move Seats left")?.click());
    expect(firstRow(dom)).toEqual(["Engineer", "3", "Vinny"]);
  });

  it("drops the body cells of a hidden column", () => {
    let api!: DataTableApi<Row>;
    function Composed() {
      api = useDataTable<Row>({
        label: "Team",
        columns: COLUMNS,
        data: DATA,
        getRowId: (row) => row.id,
        hideableColumns: true,
      });
      return (
        <TableProvider value={api}>
          <Table>
            <TableViewport>
              <TableHeader />
              <TableBody />
            </TableViewport>
          </Table>
        </TableProvider>
      );
    }
    const dom = render(<Composed />);

    act(() => api.table.getColumn("role")?.toggleVisibility(false));
    expect(headers(dom)).toEqual(["Name", "Seats"]);
    expect(firstRow(dom)).toEqual(["Vinny", "3"]);
  });

  it("in toggle mode, offers moving only inside reorder mode", () => {
    const dom = reorderable("toggle");
    expect(button(dom, "Move Name right")).toBeNull();
    expect(dom.querySelector('.data-table__head-inner[draggable="true"]')).toBeNull();

    act(() => button(dom, "Reorder columns")?.click());
    expect(button(dom, "Move Name right")).not.toBeNull();
    expect(dom.querySelectorAll('.data-table__head-inner[draggable="true"]')).toHaveLength(3);

    act(() => button(dom, "Done reordering columns")?.click());
    expect(button(dom, "Move Name right")).toBeNull();
  });

  it("never puts the resize handle inside the drag source", () => {
    // With the <th> draggable, pressing the handle started a native drag that
    // stole the pointer from the resize after its first step.
    const dom = reorderable("always", { resizable: true });
    const handles = dom.querySelectorAll(".data-table__resize-handle");
    expect(handles.length).toBeGreaterThan(0);
    for (const handle of handles) expect(handle.closest('[draggable="true"]')).toBeNull();
    expect(dom.querySelectorAll('.data-table__head-inner[draggable="true"]')).toHaveLength(3);
  });

  it("leaves the table's own columns where they are", () => {
    const dom = reorderable("always", { selection: "multiple" });
    const select = dom.querySelector("th.data-table__select-cell");
    expect(select?.querySelector('[draggable="true"]')).toBeNull();
    expect(select?.querySelector(".data-table__move")).toBeNull();
    // The first data column cannot step left past the checkbox column.
    expect(button(dom, "Move Name left")?.disabled).toBe(true);
  });

  it("moves the focused header's column with Alt+Arrow, and focus goes with it", () => {
    const dom = reorderable("always", { selection: "multiple" });
    // Column 0 is the checkbox column; 1 is Name.
    const name = dom.querySelector<HTMLElement>('[data-cell="-1:1"]');
    act(() => name?.focus());
    act(() => press(name, "ArrowRight", { altKey: true }));
    expect(headers(dom).slice(1)).toEqual(["Role", "Name", "Seats"]);
    expect(focusedCell(dom)).toBe("-1:2");
  });
});

/**
 * The settings button's drawer. The pointer drag and "Auto" need layout, which
 * jsdom does not do; both are checked in a browser (interaction/table.spec.ts).
 */
describe("column settings drawer", () => {
  const headers = (dom: HTMLElement) =>
    [...dom.querySelectorAll("thead th")].map((cell) => cell.textContent?.replace(/\s+/g, " ").trim());
  const settings = (extra: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) =>
    render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        hideableColumns
        {...extra}
      />,
    );
  const trigger = (dom: HTMLElement) =>
    dom.querySelector<HTMLButtonElement>('.data-table__toolbar button[aria-label="Columns"]')!;
  const panel = (dom: HTMLElement) => dom.querySelector<HTMLElement>(".data-table__settings")!;
  const button = (dom: HTMLElement, label: string) =>
    panel(dom).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const checkbox = (dom: HTMLElement, label: string) =>
    [...panel(dom).querySelectorAll<HTMLLabelElement>("label")]
      .find((element) => element.textContent?.trim() === label)
      ?.querySelector<HTMLInputElement>('input[type="checkbox"]');
  const footerButton = (dom: HTMLElement, text: string) =>
    [...panel(dom).querySelectorAll<HTMLButtonElement>(".data-table__settings-footer button")].find(
      (element) => element.textContent?.trim() === text,
    );
  const widthField = (dom: HTMLElement, label: string) =>
    panel(dom).querySelector<HTMLInputElement>(`input[aria-label="${label} width in pixels"]`);
  // React reads a change through the value setter its own tracker wraps, so the
  // prototype's setter is what makes the next `input` event count as one.
  const type = (field: HTMLInputElement, text: string) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, text);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  };

  it("opens inside the table, from a button that says it controls it", () => {
    const dom = settings();
    const drawer = panel(dom);
    expect(drawer.closest(".data-table")).not.toBeNull();
    expect(drawer.hidden).toBe(true);
    expect(trigger(dom).getAttribute("aria-controls")).toBe(drawer.id);
    expect(trigger(dom).getAttribute("aria-expanded")).toBe("false");

    act(() => trigger(dom).click());
    expect(drawer.hidden).toBe(false);
    expect(trigger(dom).getAttribute("aria-expanded")).toBe("true");
    expect(drawer.getAttribute("role")).toBe("dialog");
    expect(document.getElementById(drawer.getAttribute("aria-labelledby")!)?.textContent).toBe(
      "Columns",
    );
  });

  it("moves focus to the first checkbox, and Escape hands it back to the button", () => {
    const dom = settings();
    act(() => trigger(dom).click());
    expect(document.activeElement).toBe(checkbox(dom, "Name"));

    act(() => press(document.activeElement, "Escape"));
    expect(panel(dom).hidden).toBe(true);
    expect(document.activeElement).toBe(trigger(dom));
  });

  // Ticking a box is Ark's behaviour, which jsdom cannot drive (see `press`
  // below); the browser spec ticks them. Here: the boxes say what is shown.
  it("ticks the columns that are shown, and lists hidden ones unticked", () => {
    const dom = settings({ defaultColumnVisibility: { role: false } });
    expect(headers(dom)).toEqual(["Name", "Seats"]);
    expect(checkbox(dom, "Name")?.checked).toBe(true);
    expect(checkbox(dom, "Role")?.checked).toBe(false);
  });

  it("offers grips and widths only when the table allows them, and always Reset and Save", () => {
    const dom = settings();
    expect(panel(dom).querySelector(".data-table__settings-grip")).toBeNull();
    expect(panel(dom).querySelector(".data-table__settings-width")).toBeNull();
    expect(
      [...panel(dom).querySelectorAll(".data-table__settings-footer button")].map((b) =>
        b.textContent?.trim(),
      ),
    ).toEqual(["Reset", "Save"]);
  });

  it("closes from Save, keeping what changed, and hands focus back to the button", () => {
    const dom = settings({ resizable: true });
    act(() => trigger(dom).click());
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    act(() => button(dom, "Make Name wider")?.click());
    const widened = width();

    act(() => footerButton(dom, "Save")?.click());
    expect(panel(dom).hidden).toBe(true);
    expect(document.activeElement).toBe(trigger(dom));
    expect(width()).toBe(widened);
  });

  it("moves a column with Up and Down on its grip, including a hidden one, and keeps focus on it", () => {
    const dom = settings({ reorderable: "toggle", defaultColumnVisibility: { role: false } });
    act(() => trigger(dom).click());
    // Reorder mode is off — the drawer does not need it.
    const grip = button(dom, "Move Role")!;
    act(() => grip.focus());
    act(() => press(grip, "ArrowUp"));
    expect(
      [...panel(dom).querySelectorAll(".data-table__settings-item")].map((item) =>
        item.getAttribute("data-column-id"),
      ),
    ).toEqual(["role", "name", "seats"]);
    expect(document.activeElement).toBe(button(dom, "Move Role"));
    expect(panel(dom).querySelector('[role="status"]')?.textContent).toBe("Role, position 1 of 3");

    // And the grid follows: Seats up past Name.
    act(() => press(button(dom, "Move Seats"), "ArrowUp"));
    expect(headers(dom)).toEqual(["Seats", "Name"]);
  });

  it("widens and narrows a column from its buttons", () => {
    const dom = settings({ resizable: true });
    act(() => trigger(dom).click());
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    const before = width();

    act(() => button(dom, "Make Name wider")?.click());
    expect(width()).not.toBe(before);
    expect(panel(dom).querySelector('[role="status"]')?.textContent).toMatch(/^Name, \d+ pixels wide$/);
    expect(widthField(dom, "Name")?.value).toBe(width().replace("px", ""));
  });

  it("takes a typed width on Enter, clamped, and puts the old one back for text that is not one", () => {
    const dom = settings({ resizable: true });
    act(() => trigger(dom).click());
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    const field = widthField(dom, "Name")!;

    act(() => type(field, "300"));
    // Nothing moves per keystroke.
    expect(width()).not.toBe("300px");
    act(() => press(field, "Enter"));
    expect(width()).toBe("300px");
    expect(panel(dom).querySelector('[role="status"]')?.textContent).toBe("Name, 300 pixels wide");

    act(() => type(field, "wide"));
    act(() => press(field, "Enter"));
    expect(width()).toBe("300px");
    expect(widthField(dom, "Name")?.value).toBe("300");
  });

  it("resets order and widths to the table's own, and visibility to its defaults rather than to all", () => {
    const dom = settings({
      reorderable: true,
      resizable: true,
      defaultColumnVisibility: { role: false },
    });
    act(() => trigger(dom).click());
    const width = () => (dom.querySelector("colgroup col") as HTMLElement).style.width;
    const before = width();
    // Twice: the first step only passes the hidden Role.
    act(() => press(button(dom, "Move Seats"), "ArrowUp"));
    act(() => press(button(dom, "Move Seats"), "ArrowUp"));
    act(() => button(dom, "Make Name wider")?.click());
    expect(headers(dom)).toEqual(["Seats", "Name"]);

    act(() => footerButton(dom, "Reset")?.click());
    expect(headers(dom)).toEqual(["Name", "Seats"]);
    expect(width()).toBe(before);
    expect(checkbox(dom, "Role")?.checked).toBe(false);
    expect(panel(dom).querySelector('[role="status"]')?.textContent).toBe(
      "Columns reset to their defaults",
    );
    // Reset is not a close.
    expect(panel(dom).hidden).toBe(false);
  });

  it("is visibility only in card mode", () => {
    const dom = settings({ reorderable: true, resizable: true, responsive: { mode: "cards" } });
    act(() => trigger(dom).click());
    expect(panel(dom).querySelector(".data-table__settings-grip")).toBeNull();
    expect(panel(dom).querySelector(".data-table__settings-width")).toBeNull();
    expect(checkbox(dom, "Role")).not.toBeNull();
  });
});

describe("horizontal scroll buttons", () => {
  it("stay rendered but hidden while nothing is off the edge, so they can animate out", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={DATA} getRowId={(row) => row.id} />,
    );
    const pair = dom.querySelector<HTMLElement>(".data-table__scroll-buttons");
    expect(pair).not.toBeNull();
    expect(pair?.hidden).toBe(true);
  });
});

/**
 * `meta.date`: the data arrives as US-formatted strings, the table holds ISO
 * days, and the cell and the filter chip read in the column's own format.
 */
describe("date columns", () => {
  interface Hire {
    id: string;
    name: string;
    joined: string;
  }
  const HIRES: Hire[] = [
    { id: "a", name: "Vinny", joined: "2/1/2026" },
    { id: "b", name: "Tony", joined: "11/10/2025" },
    { id: "c", name: "Carmela", joined: "12/31/2025" },
  ];
  const parseUs = (value: unknown) => {
    const [m, d, y] = String(value).split("/").map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
  };
  const dmy = (date: Date) => `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}`;
  const HIRE_COLUMNS: TableColumn<Hire>[] = [
    { accessorKey: "name", header: "Name", meta: { primary: true } },
    { accessorKey: "joined", header: "Joined", meta: { filter: true, date: { parse: parseUs, format: dmy } } },
  ];
  const hires = (defaultFilters?: TableFilterInput[]) =>
    render(
      <DataTable<Hire>
        label="Hires"
        columns={HIRE_COLUMNS}
        data={HIRES}
        getRowId={(row) => row.id}
        defaultSorting={[{ id: "joined", desc: false }]}
        defaultFilters={defaultFilters}
      />,
    );
  const joined = (dom: HTMLElement) =>
    [...dom.querySelectorAll("tbody tr")].map((row) => row.lastElementChild?.textContent);

  it("shows each date in the column's format, sorted as dates rather than strings", () => {
    // As strings "2/1/2026" would sort after "12/31/2025"... and before it as
    // well as everything else, depending on the first digit. As dates it is last.
    expect(joined(hires())).toEqual(["10.11.2025", "31.12.2025", "1.2.2026"]);
  });

  it("filters on the date and words the chip in the same format", () => {
    const dom = hires([{ columnId: "joined", operator: "gt", values: ["2025-12-01"] }]);
    expect(joined(dom)).toEqual(["31.12.2025", "1.2.2026"]);
    expect(dom.querySelector(".data-table__filter-chip")?.textContent).toContain("1.12.2025");
  });
});

/**
 * Strings sort as text: case aside, and numbers inside them by value. TanStack
 * picks "alphanumeric" or "text" for a column of strings, but finds functions
 * only by name in a registry that table-core used to leave empty, so every
 * string column fell back to a plain `<` (capitals first, "Plan 10" before
 * "Plan 2") and logged a warning on each sort in development.
 */
describe("sorting strings", () => {
  interface Plan {
    id: string;
    name: string;
  }
  const PLANS: Plan[] = [
    { id: "a", name: "plan 10" },
    { id: "b", name: "Plan 2" },
    { id: "c", name: "plan 1" },
    { id: "d", name: "Basic" },
  ];
  const sorted = (sortFn?: TableColumn<Plan>["sortFn"]) => {
    const dom = render(
      <DataTable<Plan>
        label="Plans"
        // Only when given: an explicit `undefined` would replace TanStack's "auto".
        columns={[{ accessorKey: "name", header: "Name", meta: { primary: true }, ...(sortFn ? { sortFn } : {}) }]}
        data={PLANS}
        getRowId={(row) => row.id}
        defaultSorting={[{ id: "name", desc: false }]}
      />,
    );
    return [...dom.querySelectorAll("tbody tr")].map((row) => row.firstElementChild?.textContent);
  };

  it("ignores case and orders the numbers in them by value", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(sorted()).toEqual(["Basic", "plan 1", "Plan 2", "plan 10"]);
    expect(warn.mock.calls.filter((call) => String(call[0]).includes("is not registered"))).toEqual([]);
    warn.mockRestore();
  });

  it("finds a built-in a column names", () => {
    // "text" ignores case but not numbers, so 10 comes before 2; the fallback
    // would have put the capital P first.
    expect(sorted("text")).toEqual(["Basic", "plan 1", "plan 10", "Plan 2"]);
  });

  // Before the registry, every name was a type error, the real ones included.
  it("types a column's sortFn by the registered names", () => {
    const named: TableColumn<Plan> = { accessorKey: "name", sortFn: "alphanumeric" };
    // @ts-expect-error -- not a registered name
    const misspelt: TableColumn<Plan> = { accessorKey: "name", sortFn: "alphabetical" };
    expect([named, misspelt]).toHaveLength(2);
  });
});

/**
 * How many rows are selected, and the offer to reach the ones off screen, sit
 * under the rows rather than in the toolbar: at the end of the list the user
 * has been ticking down. The offer is a real button that counts the rows it
 * would add.
 */
describe("the selection footer", () => {
  const paged = () =>
    render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
        paginated
        pageSize={2}
      />,
    );
  const footer = (dom: HTMLElement) => dom.querySelector(".data-table__selection-footer");

  it("is absent while nothing is selected", () => {
    const dom = paged();
    expect(footer(dom)).toBeNull();
  });

  it("rides inside the viewport, after the table, and holds the count", () => {
    const dom = paged();
    act(() => press(dom.querySelector('[data-cell="0:1"]'), " "));

    // Inside the scroll container, so it never adds a row to the page's layout.
    expect(footer(dom)?.parentElement?.classList.contains("data-table__viewport")).toBe(true);
    expect(footer(dom)?.previousElementSibling?.tagName).toBe("TABLE");

    expect(footer(dom)?.querySelector(".data-table__selection-count")?.textContent).toBe(
      "1 row selected",
    );
    // Said once, at the bottom — not in the toolbar's bar as well.
    expect(dom.querySelectorAll(".data-table__selection-count")).toHaveLength(1);
    // A page only partly ticked has nothing hidden to offer.
    expect(footer(dom)?.querySelector("button")).toBeNull();
  });

  it("offers the hidden rows as a real button once the page is fully selected", () => {
    const dom = paged();
    const cell = dom.querySelector('[data-cell="0:1"]');
    act(() => press(cell, " "));
    act(() => press(cell, "ArrowDown", { shiftKey: true }));

    const offer = footer(dom)?.querySelector("button");
    expect(offer?.classList.contains("btn")).toBe(true);
    // Counts what it adds: two of three are selected, so one is hidden.
    expect(offer?.textContent).toBe("Select 1 hidden row");

    act(() => offer?.click());
    expect(footer(dom)?.querySelector(".data-table__selection-count")?.textContent).toBe(
      "3 rows selected",
    );
    expect(footer(dom)?.querySelector("button")).toBeNull();
  });
});

/**
 * Card mode is the phone layout. Sort and filter open sheets from labelled
 * buttons that count what is applied, the chips row goes away, and each card
 * puts its controls in the top-right corner, checkbox last.
 */
describe("row activation", () => {
  const withControls = (onRowClick: (row: Row) => void) =>
    render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
        onRowClick={onRowClick}
        rowActions={[{ id: "edit", label: "Edit", onRun: () => {} }]}
      />,
    );
  const click = (el: Element | null | undefined) =>
    act(() => {
      el?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

  it("activates on a click on the row itself", () => {
    const clicked: string[] = [];
    const dom = withControls((row) => clicked.push(row.id));
    click(dom.querySelector('[data-cell="0:2"]'));
    expect(clicked).toEqual(["a"]);
  });

  it("ignores clicks on the selection checkbox and the action menu", () => {
    const clicked: string[] = [];
    const dom = withControls((row) => clicked.push(row.id));
    const row = dom.querySelectorAll("tbody tr")[0];
    const targets = [
      row?.querySelector('.data-table__select-hit input[type="checkbox"]'),
      row?.querySelector(".data-table__select-hit label"),
      row?.querySelector(".data-table__actions-cell button"),
    ];
    for (const target of targets) expect(target).toBeTruthy();
    targets.forEach(click);
    expect(clicked).toEqual([]);
  });
});

describe("card mode", () => {
  const cards = (defaultFilters?: TableFilterInput[]) =>
    render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        selection="multiple"
        responsive={{ mode: "cards" }}
        defaultFilters={defaultFilters}
        defaultSorting={[{ id: "name", desc: false }]}
        rowActions={[{ id: "edit", label: "Edit", onRun: () => {} }]}
      />,
    );
  const button = (dom: HTMLElement, name: RegExp) =>
    [...dom.querySelectorAll<HTMLButtonElement>(".data-table__toolbar button")].find((b) =>
      name.test(b.textContent ?? ""),
    );

  it("swaps the sort and filter menus for sheet buttons, counted by badges", () => {
    const dom = cards([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    const filter = button(dom, /^Filter/);
    const sort = button(dom, /^Sort/);
    expect(filter?.querySelector(".data-table__badge")?.textContent).toBe("1");
    expect(filter?.textContent).toContain(", 1 applied");
    expect(sort?.querySelector(".data-table__badge")?.textContent).toBe("1");
    // The desktop funnel is gone.
    expect(dom.querySelector('.data-table__toolbar [aria-label="Add filter"]')).toBeNull();
  });

  it("shows no badge while nothing is applied", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={DATA}
        getRowId={(row) => row.id}
        responsive={{ mode: "cards" }}
      />,
    );
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")).toBeNull();
  });

  it("keeps filters out of the chips row, which the sheet replaces", () => {
    const dom = cards([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    expect(dom.querySelector(".data-table__subbar")).toBeNull();
    expect(dom.querySelector(".data-table__filter-chip")).toBeNull();
  });

  it("counts only complete conditions on the badge", () => {
    const dom = cards([
      { columnId: "role", operator: "is-any-of", values: ["Engineer"] },
      { columnId: "role", operator: "is-any-of", values: [] },
    ]);
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")?.textContent).toBe("1");
  });

  it("opens with every field as a section, and drops unfilled drafts on close", async () => {
    const dom = cards([{ columnId: "role", operator: "is-any-of", values: ["Engineer"] }]);
    await act(async () => {
      button(dom, /^Filter/)?.click();
      await Promise.resolve();
    });
    // Both sheets are mounted; the filter one is the one titled "Filter".
    const sheet = [...document.querySelectorAll(".data-table__sheet")].find(
      (el) => el.querySelector("h2")?.textContent === "Filter",
    );
    expect(sheet).not.toBeUndefined();
    const titles = [...(sheet?.querySelectorAll(".data-table__sheet-section-title") ?? [])].map(
      (title) => title.firstElementChild?.textContent,
    );
    // One per filterable column, with nothing added first.
    expect(titles).toEqual(["Role"]);
    // Every field has a condition to edit while the sheet is open.
    expect(sheet?.querySelectorAll(".data-table__sheet-filter").length).toBe(titles.length);
    // A section says what it applies, so it reads collapsed.
    expect(sheet?.textContent).toContain("is any of Engineer");

    const done = [...(sheet?.querySelectorAll("button") ?? [])].find(
      (b) => b.textContent === "Done",
    );
    await act(async () => {
      done?.click();
      await Promise.resolve();
    });
    // The drafts are gone; the real filter stays.
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")?.textContent).toBe("1");
    await act(async () => {
      button(dom, /^Filter/)?.click();
      await Promise.resolve();
    });
    const filled = [...(sheet?.querySelectorAll(".data-table__sheet-filter") ?? [])].filter((el) =>
      el.querySelector('[aria-label^="Clear filter"]'),
    );
    expect(filled).toHaveLength(1);
  });

  it("seeds an empty draft for an unfiltered field, and never counts or keeps it", async () => {
    const dom = cards();
    const filterSheet = () =>
      [...document.querySelectorAll(".data-table__sheet")].find(
        (el) => el.querySelector("h2")?.textContent === "Filter",
      );
    await act(async () => {
      button(dom, /^Filter/)?.click();
      await Promise.resolve();
    });
    // Role has no filter, yet its section has a condition to edit.
    expect(filterSheet()?.querySelectorAll(".data-table__sheet-filter")).toHaveLength(1);
    expect(button(dom, /^Filter/)?.querySelector(".data-table__badge")).toBeNull();
    await act(async () => {
      [...(filterSheet()?.querySelectorAll("button") ?? [])]
        .find((b) => b.textContent === "Done")
        ?.click();
      await Promise.resolve();
    });
    // Closed, the draft is gone: no condition is left behind to be reported.
    expect(filterSheet()?.querySelectorAll(".data-table__sheet-filter")).toHaveLength(0);
  });

  it("puts the row actions and then the checkbox at the card's top-right", () => {
    const dom = cards();
    const header = dom.querySelector(".data-table__card-header");
    const children = [...(header?.children ?? [])];
    expect(children[0]?.classList.contains("data-table__card-title")).toBe(true);
    const controls = header?.querySelector(".data-table__card-controls");
    expect(controls).toBe(children[children.length - 1]);
    const last = controls?.lastElementChild;
    expect(last?.querySelector('input[type="checkbox"]') ?? last).not.toBeNull();
    expect(controls?.querySelector('[aria-label^="Actions for"]')).not.toBeNull();
  });
});

/**
 * Ark's `Checkbox` does not toggle under a synthetic click in jsdom — its state
 * machine wants real pointer events — so selection is exercised through the
 * keyboard path instead. That is the better test anyway: the keyboard path is
 * ours (core's `gridKeyDown` and the selection model), while the checkbox's own
 * behaviour belongs to the component library's tests.
 */
function press(element: Element | null, key: string, init: KeyboardEventInit = {}) {
  element?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, ...init }));
}

describe("virtualization needs a cap (#282)", () => {
  const MANY: Row[] = Array.from({ length: 200 }, (_, i) => ({
    id: `r${i}`,
    name: `Person ${i}`,
    role: i % 2 ? "Admin" : "Engineer",
    seats: i,
  }));
  const bodyRows = (dom: HTMLElement) =>
    dom.querySelectorAll("tbody tr:not(.data-table__spacer)").length;

  it("renders every row of an uncapped table, with no spacers", () => {
    const dom = render(
      <DataTable<Row> label="Team" columns={COLUMNS} data={MANY} getRowId={(row) => row.id} />,
    );
    expect(bodyRows(dom)).toBe(200);
    expect(dom.querySelector(".data-table__spacer")).toBeNull();
  });

  it("virtualizes once the table has a maxHeight", () => {
    const dom = render(
      <DataTable<Row>
        label="Team"
        columns={COLUMNS}
        data={MANY}
        getRowId={(row) => row.id}
        maxHeight={320}
      />,
    );
    expect(bodyRows(dom)).toBeLessThan(200);
  });

  it("counts the viewport part's own maxHeight as a cap", () => {
    function Composed() {
      const api = useDataTable<Row>({
        label: "Team",
        columns: COLUMNS,
        data: MANY,
        getRowId: (row) => row.id,
      });
      return (
        <TableProvider value={api}>
          <Table>
            <TableViewport maxHeight={320}>
              <TableHeader />
              <TableBody />
            </TableViewport>
          </Table>
        </TableProvider>
      );
    }
    const dom = render(<Composed />);
    expect(bodyRows(dom)).toBeLessThan(200);
  });

  it("warns once when `virtual` is asked for with no cap, and not by default", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      render(
        <DataTable<Row> label="Team" columns={COLUMNS} data={MANY} getRowId={(row) => row.id} />,
      );
      expect(warn.mock.calls.filter(([m]) => String(m).includes("`virtual`"))).toHaveLength(0);
      act(() => root.unmount());
      container.remove();

      render(
        <DataTable<Row>
          label="Team"
          columns={COLUMNS}
          data={MANY}
          getRowId={(row) => row.id}
          virtual
        />,
      );
      expect(warn.mock.calls.filter(([m]) => String(m).includes("`virtual`"))).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  });
});

function focusedCell(dom: HTMLElement): string | null {
  return dom.querySelector('[data-cell][tabindex="0"]')?.getAttribute("data-cell") ?? null;
}
