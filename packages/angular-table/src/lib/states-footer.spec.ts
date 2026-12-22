/**
 * The loading skeleton and the column footers, from the built package.
 *
 * The spec imports `dist/`, not `src/`, for the reason angular-charts' does:
 * `uioDataTable` declares its inputs with `input()`, which only the Angular
 * compiler recognises, and this suite runs on JIT with no compiler plugin, so
 * the other specs here cannot mount the body's parts at all. ng-packagr's
 * partial declarations are linked by the JIT compiler at runtime, so what binds
 * here is exactly what ships. CI's setup step builds every package before any
 * test; locally, build this package first.
 *
 * Both parts were broken in a way only a real mount shows. The loading state
 * was a component placed on an `<ng-container>`, which threw (issue #212), and
 * there was no footer part at all (issue #213). The markup asserted is React's
 * `TableLoading` and `TableFooter`; the parity cases "loading with no rows" and
 * "column footers" compare the same two element for element in a browser.
 */
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { TableColumn } from "@ui-organized/table-core";
import { UioDataTable } from "../../dist/fesm2022/ui-organized-angular-table.mjs";

interface Row {
  id: string;
  name: string;
  seats: number;
}

const ROWS: Row[] = [
  { id: "1", name: "Vinny Rossi", seats: 3 },
  { id: "2", name: "Tony Soprano", seats: 5 },
  { id: "3", name: "Carmela Soprano", seats: 2 },
];

const PLAIN: TableColumn<Row>[] = [
  { accessorKey: "name", header: "Name", meta: { primary: true } },
  { accessorKey: "seats", header: "Seats" },
];

const WITH_FOOTERS: TableColumn<Row>[] = [
  { accessorKey: "name", header: "Name", footer: "Total", meta: { primary: true } },
  {
    accessorKey: "seats",
    header: "Seats",
    footer: ({ table }) =>
      String(table.getCoreRowModel().rows.reduce((sum, row) => sum + row.original.seats, 0)),
  },
];

@Component({
  standalone: true,
  imports: [UioDataTable],
  template: `
    <div
      uioDataTable
      [data]="data()"
      [columns]="columns()"
      [getRowId]="rowId"
      label="Members"
      [loading]="loading()"
      [size]="size()"
      [virtual]="false"
    ></div>
  `,
})
class Host {
  readonly data = signal<readonly Row[]>([]);
  readonly columns = signal<readonly TableColumn<Row>[]>(PLAIN);
  readonly loading = signal(false);
  readonly size = signal<"sm" | "md" | "lg">("md");
  readonly rowId = (row: Row) => row.id;
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
// Vitest has no TestBed integration of its own, so each test starts a fresh module.
afterEach(() => TestBed.resetTestingModule());

async function mount(setup: (host: Host) => void) {
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    root,
    host: fixture.componentInstance,
    body: () => root.querySelector("tbody.data-table__body")!,
    foot: () => root.querySelector("tfoot"),
  };
}

describe("the loading skeleton (issue #212)", () => {
  it("renders eight skeleton rows while the first load has nothing to show", async () => {
    const { body } = await mount((host) => host.loading.set(true));

    const rows = [...body().querySelectorAll(":scope > tr")];
    expect(rows).toHaveLength(8);
    for (const row of rows) {
      expect(row.className).toBe("data-table__row");
      // Decoration: the busy state is announced on the table, not per bar.
      expect(row.getAttribute("aria-hidden")).toBe("true");
      // One cell per visible column, so the skeleton holds the table's own widths.
      const cells = [...row.children];
      expect(cells.map((cell) => [cell.tagName, cell.className])).toEqual([
        ["TD", "data-table__skeleton-cell"],
        ["TD", "data-table__skeleton-cell"],
      ]);
    }
  });

  it("varies each column's bar by its id and sizes it to the table's size, as React does", async () => {
    const { body, fixture, host } = await mount((h) => h.loading.set(true));

    const bars = () =>
      [...body().querySelectorAll(":scope > tr:first-child .skeleton")] as HTMLElement[];
    // React's formula: 55 + (id.length * 7) % 35 percent, so "name" and "seats" differ.
    expect(bars().map((bar) => bar.style.width)).toEqual(["83%", "55%"]);
    expect(bars().map((bar) => bar.style.height)).toEqual(["12px", "12px"]);

    host.size.set("sm");
    await fixture.whenStable();
    expect(bars().map((bar) => bar.style.height)).toEqual(["10px", "10px"]);
  });

  it("gives way to the rows when the data lands", async () => {
    const { body, fixture, host } = await mount((h) => h.loading.set(true));
    expect(body().querySelectorAll(".data-table__skeleton-cell").length).toBeGreaterThan(0);

    host.data.set(ROWS);
    host.loading.set(false);
    await fixture.whenStable();

    expect(body().querySelectorAll(".data-table__skeleton-cell")).toHaveLength(0);
    expect(body().querySelectorAll(":scope > tr")).toHaveLength(3);
  });

  it("keeps rows already on screen rather than replacing them with a skeleton", async () => {
    const { body } = await mount((host) => {
      host.data.set(ROWS);
      host.loading.set(true);
    });

    expect(body().querySelectorAll(".data-table__skeleton-cell")).toHaveLength(0);
    expect(body().querySelectorAll(":scope > tr")).toHaveLength(3);
  });

  it("comes back when a reload empties the table", async () => {
    const { body, fixture, host } = await mount((h) => h.data.set(ROWS));

    host.data.set([]);
    host.loading.set(true);
    await fixture.whenStable();

    expect(body().querySelectorAll(":scope > tr")).toHaveLength(8);
  });
});

describe("column footers (issue #213)", () => {
  it("renders no tfoot when no column has a footer", async () => {
    const { foot } = await mount((host) => host.data.set(ROWS));
    expect(foot()).toBeNull();
  });

  it("renders each column's footer, string or function, after the body", async () => {
    const { root, foot } = await mount((host) => {
      host.data.set(ROWS);
      host.columns.set(WITH_FOOTERS);
    });

    const tfoot = foot()!;
    expect(tfoot).not.toBeNull();
    expect(tfoot.className).toBe("data-table__foot");
    // Inside the table, after the body, as the content model requires.
    expect(tfoot.parentElement!.tagName).toBe("TABLE");
    expect(tfoot.previousElementSibling!.tagName).toBe("TBODY");
    expect(root.querySelectorAll("tfoot")).toHaveLength(1);

    const rows = [...tfoot.children];
    expect(rows.map((row) => [row.tagName, row.className])).toEqual([["TR", "data-table__row"]]);
    const cells = [...rows[0]!.children];
    expect(cells.map((cell) => [cell.tagName, cell.className])).toEqual([
      ["TD", "data-table__cell"],
      ["TD", "data-table__cell"],
    ]);
    expect(cells.map((cell) => cell.textContent!.trim())).toEqual(["Total", "10"]);
  });

  it("comes and goes with the columns that define one", async () => {
    const { fixture, host, foot } = await mount((h) => h.data.set(ROWS));
    expect(foot()).toBeNull();

    host.columns.set(WITH_FOOTERS);
    await fixture.whenStable();
    expect(foot()).not.toBeNull();

    host.columns.set(PLAIN);
    await fixture.whenStable();
    expect(foot()).toBeNull();
  });
});
