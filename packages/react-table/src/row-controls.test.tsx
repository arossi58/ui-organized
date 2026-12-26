// @vitest-environment jsdom
/**
 * A row's own controls, its checkbox and its actions button, are the same
 * elements across re-renders that do not change the row (#270, #280).
 *
 * The table adds two columns of its own, and React renders a column's `cell`
 * as a component: a new function is a new component type, and a new type
 * replaces the element. When either column was rebuilt (new cell metrics, a
 * new `rowActions` array), the next render of a row swapped its checkbox for a
 * fresh one. A click whose press and release straddled that render did
 * nothing, and focus on the old checkbox fell to the page.
 */
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { registerIconSet } from "@ui-organized/react";
import { DataTable } from "./DataTable/index.js";
import type { RowAction, TableColumn } from "./core/types.js";

interface Row {
  id: string;
  name: string;
}

const DATA: Row[] = [
  { id: "a", name: "Vinny" },
  { id: "b", name: "Tony" },
  { id: "c", name: "Carmela" },
];

const COLUMNS: TableColumn<Row>[] = [{ accessorKey: "name", header: "Name", meta: { primary: true } }];

const actions = (): RowAction<Row>[] => [{ id: "edit", label: "Edit", onRun: () => {} }];

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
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
  act(() => root.unmount());
  container.remove();
});

/** The harness: every prop stable unless the test changes it on purpose. */
function mount() {
  let setData!: (next: Row[]) => void;
  let setRowActions!: (next: RowAction<Row>[]) => void;
  function Harness() {
    const [data, set] = useState(DATA);
    const [rowActions, setActions] = useState(actions);
    setData = set;
    setRowActions = setActions;
    return (
      <DataTable<Row>
        label="Members"
        columns={COLUMNS}
        data={data}
        getRowId={(row) => row.id}
        selection="multiple"
        rowActions={rowActions}
      />
    );
  }
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(<Harness />));
  const row = (id: string) =>
    [...container.querySelectorAll<HTMLTableRowElement>("tbody tr")].find((tr) =>
      tr.textContent?.includes(DATA.find((r) => r.id === id)!.name),
    )!;
  const checkbox = (id: string) => row(id).querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const actionsButton = (id: string) =>
    row(id).querySelector<HTMLButtonElement>('button[aria-label*="actions" i]')!;
  return {
    checkbox,
    actionsButton,
    refresh: () => act(() => setData(DATA.map((r) => ({ ...r })))),
    newRowActions: () => act(() => setRowActions(actions())),
  };
}

describe("DataTable row controls", () => {
  it("keeps a focused checkbox when data is refreshed with equal rows (#270)", () => {
    const table = mount();
    // In a browser the first cell metrics arrive after mount and rebuild the
    // table's columns; the refresh is the next render every row gets.
    table.newRowActions();
    const box = table.checkbox("b");
    act(() => box.focus());
    expect(document.activeElement).toBe(box);

    table.refresh();
    expect(table.checkbox("b")).toBe(box);
    expect(document.activeElement).toBe(box);
  });

  it("keeps a focused actions button when data is refreshed (#270)", () => {
    const table = mount();
    table.newRowActions();
    const button = table.actionsButton("b");
    expect(button).not.toBeNull();
    act(() => button.focus());

    table.refresh();
    expect(table.actionsButton("b")).toBe(button);
    expect(document.activeElement).toBe(button);
  });

  it("keeps the controls when the table's own columns are rebuilt (#280)", () => {
    const table = mount();
    const box = table.checkbox("b");
    const button = table.actionsButton("b");

    // Rebuilds the selection and actions columns without touching any row,
    // as new cell metrics do once the table has been measured.
    table.newRowActions();
    // Focus is what re-rendered a row with the rebuilt cells.
    act(() => box.focus());
    expect(table.checkbox("b")).toBe(box);
    expect(document.activeElement).toBe(box);
    expect(table.actionsButton("b")).toBe(button);
  });
});
