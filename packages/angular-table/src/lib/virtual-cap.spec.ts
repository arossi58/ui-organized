/**
 * #282: only a table with a `maxHeight` virtualizes. An uncapped one renders
 * every row with no virtualizer, and asking for `virtual` there warns once in
 * development.
 *
 * Against the built package, as `states-footer.spec.ts` is: the parts read
 * signal inputs, which the JIT compiler cannot bind from a template.
 */
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TableColumn, VirtualConfig } from "@ui-organized/table-core";
import { UioDataTable } from "../../dist/fesm2022/ui-organized-angular-table.mjs";

interface Row {
  id: string;
  name: string;
}

const MANY: Row[] = Array.from({ length: 200 }, (_, i) => ({ id: `r${i}`, name: `Person ${i}` }));
const COLUMNS: TableColumn<Row>[] = [{ accessorKey: "name", header: "Name", meta: { primary: true } }];

@Component({
  standalone: true,
  imports: [UioDataTable],
  template: `
    <div
      uioDataTable
      [data]="data"
      [columns]="columns"
      [getRowId]="rowId"
      label="Members"
      [maxHeight]="maxHeight()"
      [virtual]="virtual()"
    ></div>
  `,
})
class Host {
  readonly data = MANY;
  readonly columns = COLUMNS;
  readonly maxHeight = signal<number | undefined>(undefined);
  readonly virtual = signal<boolean | VirtualConfig | undefined>(undefined);
  readonly rowId = (row: Row) => row.id;
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => TestBed.resetTestingModule());

async function mount(setup: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  return {
    root,
    rows: () => root.querySelectorAll("tbody tr[data-row-id]").length,
  };
}

const capWarnings = (warn: { mock: { calls: unknown[][] } }) =>
  warn.mock.calls.filter(([message]) => String(message).includes("`virtual`"));

describe("virtualization needs a cap (#282)", () => {
  it("renders every row of an uncapped table, with no spacers", async () => {
    const { root, rows } = await mount();
    expect(rows()).toBe(200);
    expect(root.querySelector(".data-table__spacer")).toBeNull();
  });

  it("virtualizes once the table has a maxHeight", async () => {
    const { rows } = await mount((host) => host.maxHeight.set(320));
    expect(rows()).toBeLessThan(200);
  });

  it("warns when `virtual` is asked for with no cap, and not by default", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await mount();
      expect(capWarnings(warn)).toHaveLength(0);
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      await mount((host) => host.virtual.set(true));
      expect(capWarnings(warn)).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  });
});
