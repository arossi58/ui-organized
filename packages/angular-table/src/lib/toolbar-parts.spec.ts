/**
 * The toolbar's parts, composed into a toolbar of the caller's own, from the
 * built package.
 *
 * `dist/`, not `src/`, for the reason `states-footer.spec.ts` gives: the parts'
 * inputs are `input()`s, which JIT never registers, and the inputs are half of
 * what is tested here. CI builds every package before any test; locally, build
 * this one first.
 *
 * What these pin, beyond each part's markup (the default toolbar is built from
 * the same parts, so the parity cases compare that with React's element for
 * element): that a part puts no element of its own in the DOM, which is the
 * whole reason they are written on `<ng-container>`; that every input reaches
 * its markup; that the caller's order and the caller's own elements between
 * them survive; that a part removed by the caller takes all of its elements
 * with it; and that the settings drawer, which has no host element to search
 * under, still finds its own panel. Issue #215.
 */
import { Component, provideZonelessChangeDetection, signal, viewChild } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { UioSheet } from "@ui-organized/angular";
import type { TableColumn } from "@ui-organized/table-core";
import {
  UioTableActions,
  UioTableExportMenu,
  UioTableFilterAdd,
  UioTableScrollButtons,
  UioTableSearch,
  UioTableSheetButton,
  UioTableSortMenu,
  UioTableViewOptions,
  createDataTable,
  provideDataTable,
  type DataTableApi,
} from "../../dist/fesm2022/ui-organized-angular-table.mjs";

interface Row {
  id: string;
  name: string;
  role: string;
}

const DATA: Row[] = [
  { id: "1", name: "Vinny Rossi", role: "Engineer" },
  { id: "2", name: "Tony Soprano", role: "Owner" },
];

const COLUMNS: TableColumn<Row>[] = [
  { accessorKey: "name", header: "Name", meta: { primary: true, filter: true } },
  { accessorKey: "role", header: "Role", meta: { filter: { type: "enum" } } },
];

let api: DataTableApi<Row>;

function build() {
  api = TestBed.runInInjectionContext(() =>
    createDataTable<Row>(() => ({
      label: "Members",
      data: DATA,
      columns: COLUMNS,
      getRowId: (row: Row) => row.id,
      hideableColumns: true,
      actions: [{ id: "invite", label: "Invite", onRun: () => {} }],
    })),
  );
}

/** Every part, in an order the default toolbar never uses, around elements of the caller's own. */
@Component({
  standalone: true,
  imports: [
    UioTableActions,
    UioTableExportMenu,
    UioTableFilterAdd,
    UioTableScrollButtons,
    UioTableSearch,
    UioTableSheetButton,
    UioTableSortMenu,
    UioTableViewOptions,
    UioSheet,
  ],
  providers: [provideDataTable(() => api)],
  template: `
    <div class="data-table">
      <div class="data-table__toolbar">
        <span class="mine-first"></span>
        <ng-container uioTableExportMenu label="Download" />
        @if (showSort()) {
          <ng-container uioTableSortMenu label="Order" />
        }
        <ng-container uioTableFilterAdd [iconOnly]="iconOnly()" label="Narrow" />
        <ng-container uioTableViewOptions label="Fields" />
        <ng-container uioTableActions [actions]="actions()" />
        <ng-container uioTableScrollButtons leftLabel="Back" rightLabel="Forward" />
        <ng-container uioTableSearch placeholder="Find a member" label="Find members" />
        <ng-container
          uioTableSheetButton
          [sheet]="views"
          label="Views"
          [count]="saved()"
          unit="saved"
        />
        <uio-sheet #views="uioSheet" side="bottom"></uio-sheet>
        <span class="mine-last"></span>
      </div>
    </div>
  `,
})
class CustomToolbar {
  readonly showSort = signal(true);
  readonly iconOnly = signal(true);
  readonly saved = signal(0);
  readonly actions = signal<{ id: string; label: string; onRun: () => void }[] | undefined>(
    undefined,
  );
  readonly sheet = viewChild(UioSheet);
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  build();
});
afterEach(() => TestBed.resetTestingModule());

async function mount() {
  const fixture = TestBed.createComponent(CustomToolbar);
  document.body.append(fixture.nativeElement as HTMLElement);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  const toolbar = root.querySelector<HTMLElement>(".data-table__toolbar")!;
  const settle = async () => {
    TestBed.tick();
    await fixture.whenStable();
  };
  /** The toolbar's children, as a tag and its first class or its accessible name. */
  const shape = () =>
    [...toolbar.children].map((el) => {
      const name = el.getAttribute("aria-label");
      const label = name ? `[${name}]` : `.${el.classList[0] ?? ""}`;
      return `${el.localName}${label}`;
    });
  return { fixture, root, toolbar, host: fixture.componentInstance, settle, shape };
}

const button = (scope: ParentNode, name: string) =>
  scope.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);

describe("toolbar parts composed by the caller (issue #215)", () => {
  it("render their own elements in the caller's order, and no element of their own", async () => {
    const { toolbar, shape } = await mount();

    // Nothing but what each part renders in React, where the caller put it:
    // no `ng-container`, no host element, no wrapper.
    expect(shape()).toEqual([
      "span.mine-first",
      "button[Download]",
      "button[Order]",
      "button[Narrow]",
      "button[Fields]",
      "div.data-table__settings",
      "div.data-table__toolbar-actions",
      "div.data-table__scroll-buttons",
      "div.data-table__search",
      "button.btn",
      "span.mine-last",
    ]);
    // `uio-menu` and `uio-sheet` take their own hosts out of the DOM while closed.
    expect(toolbar.querySelector("ng-container, [uiotablesortmenu], [uiotablesearch]")).toBeNull();
  });

  it("pass every input through to their markup", async () => {
    const { toolbar } = await mount();

    // Search: placeholder on the field, label as its accessible name.
    const search = toolbar.querySelector<HTMLInputElement>(".data-table__search input")!;
    expect(search.placeholder).toBe("Find a member");
    expect(search.getAttribute("aria-label")).toBe("Find members");

    // Scroll buttons: both names.
    expect(button(toolbar, "Back")).not.toBeNull();
    expect(button(toolbar, "Forward")).not.toBeNull();

    // Actions: the table's own, absent an override.
    expect(toolbar.querySelector(".data-table__toolbar-actions")!.textContent!.trim()).toBe(
      "Invite",
    );

    // View options: the button's name, the drawer's title, its close button.
    const drawer = toolbar.querySelector(".data-table__settings")!;
    expect(drawer.querySelector(".data-table__settings-title")!.textContent!.trim()).toBe("Fields");
    expect(button(drawer, "Close fields")).not.toBeNull();

    // Filter add, icon-only: the label is the button's name and the menu's.
    expect(button(toolbar, "Narrow")!.textContent!.trim()).toBe("");

    // Sheet button: label, and no badge while nothing is counted.
    const sheetButton = toolbar.querySelector<HTMLButtonElement>(
      ":scope > button.btn:not([aria-label])",
    )!;
    expect(sheetButton.textContent!.trim()).toBe("Views");
    expect(sheetButton.querySelector(".data-table__badge")).toBeNull();
  });

  it("follow their inputs as they change", async () => {
    const { toolbar, host, settle } = await mount();

    host.actions.set([{ id: "export", label: "Export all", onRun: () => {} }]);
    host.iconOnly.set(false);
    host.saved.set(2);
    await settle();

    expect(toolbar.querySelector(".data-table__toolbar-actions")!.textContent!.trim()).toBe(
      "Export all",
    );
    // The filter bar's shape: the label as visible text.
    const narrow = [...toolbar.querySelectorAll("button")].find(
      (el) => el.textContent!.trim() === "Narrow",
    );
    expect(narrow).toBeDefined();
    const sheetButton = [...toolbar.querySelectorAll("button")].find((el) =>
      el.textContent!.includes("Views"),
    )!;
    expect(sheetButton.querySelector(".data-table__badge")!.textContent).toBe("2");
    expect(sheetButton.querySelector(".data-table__sr-only")!.textContent).toBe(", 2 saved");
  });

  it("take every element with them when the caller removes them, and bring them back", async () => {
    const { host, settle, shape } = await mount();
    expect(shape()).toContain("button[Order]");

    host.showSort.set(false);
    await settle();
    expect(shape()).not.toContain("button[Order]");
    expect(shape().slice(0, 3)).toEqual(["span.mine-first", "button[Download]", "button[Narrow]"]);

    host.showSort.set(true);
    await settle();
    expect(shape().slice(0, 4)).toEqual([
      "span.mine-first",
      "button[Download]",
      "button[Order]",
      "button[Narrow]",
    ]);
  });

  it("render nothing when there is nothing to offer, as React's return null", async () => {
    const { host, settle, shape } = await mount();
    host.actions.set([]);
    await settle();
    expect(shape()).not.toContain("div.data-table__toolbar-actions");
  });

  it("open the settings drawer from its button, which finds its panel without a host element", async () => {
    const { toolbar, settle } = await mount();
    const drawer = toolbar.querySelector<HTMLElement>(".data-table__settings")!;
    expect(drawer.hidden).toBe(true);

    button(toolbar, "Fields")!.click();
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(drawer.hidden).toBe(false);
    expect(button(toolbar, "Fields")!.getAttribute("aria-expanded")).toBe("true");
    // Focus moved into the drawer: `focusOpenedSettings` found the panel among
    // the part's own nodes.
    expect(drawer.contains(document.activeElement)).toBe(true);

    // Escape closes it and puts focus back on its button.
    drawer.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(drawer.hidden).toBe(true);
    expect(document.activeElement).toBe(button(toolbar, "Fields"));
  });

  it("act on the table: the sort menu sorts, the search searches", async () => {
    const { toolbar, settle } = await mount();

    const search = toolbar.querySelector<HTMLInputElement>(".data-table__search input")!;
    search.value = "Vinny";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(api.search()).toBe("Vinny");

    button(toolbar, "Order")!.click();
    await settle();
    const byRole = document.querySelector<HTMLElement>(
      '[role="menuitemradio"][data-value="role"]',
    )!;
    byRole.click();
    await settle();
    expect(api.state().sorting).toEqual([{ id: "role", desc: false }]);
  });
});
