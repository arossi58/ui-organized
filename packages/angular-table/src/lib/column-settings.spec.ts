import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { createDataTable } from "./core/create-data-table.js";
import { UIO_DATA_TABLE } from "./core/table-context.js";
import { UioTableToolbar } from "./components/table-toolbar.js";
import type { DataTableApi, TableColumn, UseDataTableOptions } from "./core/types.js";

/**
 * The settings button's drawer, mounted in the toolbar. Mirrors React's
 * "column settings drawer"; the pointer drag and "Auto" need layout and are
 * checked in a browser.
 */

interface Row {
  id: string;
  name: string;
  role: string;
  seats: number;
}

const DATA: Row[] = [
  { id: "1", name: "Vinny", role: "Engineer", seats: 3 },
  { id: "2", name: "Tony", role: "Admiral", seats: 1 },
];

const COLUMNS: TableColumn<Row>[] = [
  { accessorKey: "name", header: "Name", meta: { primary: true } },
  { accessorKey: "role", header: "Role" },
  { accessorKey: "seats", header: "Seats" },
];

let api: DataTableApi<Row>;

function build(extra: Partial<UseDataTableOptions<Row>>) {
  const options: UseDataTableOptions<Row> = {
    label: "Team",
    columns: COLUMNS,
    data: DATA,
    getRowId: (row: Row) => row.id,
    hideableColumns: true,
    ...extra,
  };
  api = TestBed.runInInjectionContext(() => createDataTable<Row>(() => options));
  return api;
}

@Component({
  standalone: true,
  imports: [UioTableToolbar],
  providers: [{ provide: UIO_DATA_TABLE, useFactory: () => api }],
  template: `<div uioTableToolbar></div>`,
})
class ToolbarHost {}

describe("the column settings drawer", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });
  afterEach(() => TestBed.resetTestingModule());

  const mount = () => {
    const fixture = TestBed.createComponent(ToolbarHost);
    fixture.detectChanges();
    document.body.append(fixture.nativeElement as HTMLElement);
    const dom = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      TestBed.tick();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, dom, settle };
  };
  const trigger = (dom: HTMLElement) =>
    dom.querySelector<HTMLButtonElement>('button[aria-label="Columns"]')!;
  const panel = (dom: HTMLElement) => dom.querySelector<HTMLElement>(".data-table__settings")!;
  const button = (dom: HTMLElement, label: string) =>
    panel(dom).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  const footerButton = (dom: HTMLElement, text: string) =>
    [...panel(dom).querySelectorAll<HTMLButtonElement>(".data-table__settings-footer button")].find(
      (element) => element.textContent?.trim() === text,
    ) ?? null;
  const widthField = (dom: HTMLElement, label: string) =>
    panel(dom).querySelector<HTMLInputElement>(`input[aria-label="${label} width in pixels"]`);
  const visibleOrder = () =>
    api.table
      .getVisibleLeafColumns()
      .map((column) => column.id)
      .filter((id) => !id.startsWith("__"));

  it("opens from a button that says it controls it, and Escape closes it", async () => {
    build({});
    const { dom, settle } = mount();
    const drawer = panel(dom);
    expect(drawer.hidden).toBe(true);
    expect(trigger(dom).getAttribute("aria-controls")).toBe(drawer.id);
    expect(trigger(dom).getAttribute("aria-expanded")).toBe("false");

    trigger(dom).click();
    await settle();
    expect(drawer.hidden).toBe(false);
    expect(trigger(dom).getAttribute("aria-expanded")).toBe("true");
    expect(drawer.getAttribute("role")).toBe("dialog");
    drawer.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(drawer.hidden).toBe(true);
    // A second pass, for the open's deferred focus — which must not move it.
    await settle();
    expect(document.activeElement).toBe(trigger(dom));
  });

  it("moves a column with Up and Down on its grip, including a hidden one", async () => {
    build({ reorderable: "toggle", defaultColumnVisibility: { role: false } });
    const { dom, settle } = mount();
    trigger(dom).click();
    await settle();
    // Reorder mode is off — the drawer does not need it.
    button(dom, "Move Role")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
    );
    await settle();
    expect(
      [...panel(dom).querySelectorAll(".data-table__settings-item")].map((item) =>
        item.getAttribute("data-column-id"),
      ),
    ).toEqual(["role", "name", "seats"]);
    expect(panel(dom).querySelector('[role="status"]')?.textContent?.trim()).toBe(
      "Role, position 1 of 3",
    );

    button(dom, "Move Seats")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
    );
    await settle();
    expect(visibleOrder()).toEqual(["seats", "name"]);
  });

  it("widens a column, and Save closes the drawer keeping it", async () => {
    build({ resizable: true });
    const { dom, settle } = mount();
    trigger(dom).click();
    await settle();
    const before = api.table.getColumn("name")!.getSize();
    button(dom, "Make Name wider")!.click();
    await settle();
    const widened = api.table.getColumn("name")!.getSize();
    expect(widened).toBeGreaterThan(before);
    footerButton(dom, "Save")!.click();
    await settle();
    expect(panel(dom).hidden).toBe(true);
    expect(document.activeElement).toBe(trigger(dom));
    expect(api.table.getColumn("name")!.getSize()).toBe(widened);
  });

  it("takes a typed width on Enter or change, and puts the old one back for text that is not one", async () => {
    build({ resizable: true });
    const { dom, settle } = mount();
    trigger(dom).click();
    await settle();
    const size = () => api.table.getColumn("name")!.getSize();
    const field = widthField(dom, "Name")!;
    field.value = "300";
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();
    expect(size()).toBe(300);
    field.value = "250";
    field.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(size()).toBe(250);
    field.value = "wide";
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();
    expect(size()).toBe(250);
    expect(widthField(dom, "Name")!.value).toBe("250");
  });

  it("resets order and widths, and visibility to the table's defaults rather than to all", async () => {
    build({ reorderable: true, resizable: true, defaultColumnVisibility: { role: false } });
    const { dom, settle } = mount();
    trigger(dom).click();
    await settle();
    const before = api.table.getColumn("name")!.getSize();
    for (let step = 0; step < 2; step++) {
      button(dom, "Move Seats")!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
      );
      await settle();
    }
    button(dom, "Make Name wider")!.click();
    await settle();
    expect(visibleOrder()).toEqual(["seats", "name"]);
    footerButton(dom, "Reset")!.click();
    await settle();
    expect(visibleOrder()).toEqual(["name", "seats"]);
    expect(api.table.getColumn("name")!.getSize()).toBe(before);
    expect(panel(dom).querySelector('[role="status"]')?.textContent?.trim()).toBe(
      "Columns reset to their defaults",
    );
    expect(panel(dom).hidden).toBe(false);
  });

  it("offers grips and widths only when the table allows them, and always Reset and Save", () => {
    build({});
    const { dom } = mount();
    expect(panel(dom).querySelector(".data-table__settings-grip")).toBeNull();
    expect(panel(dom).querySelector(".data-table__settings-width")).toBeNull();
    expect(
      [...panel(dom).querySelectorAll(".data-table__settings-footer button")].map((b) =>
        b.textContent?.trim(),
      ),
    ).toEqual(["Reset", "Save"]);
  });

  it("is visibility only in card mode", () => {
    build({ reorderable: true, resizable: true, responsive: { mode: "cards" } });
    const { dom } = mount();
    expect(panel(dom).querySelector(".data-table__settings-grip")).toBeNull();
    expect(panel(dom).querySelector(".data-table__settings-width")).toBeNull();
    expect(panel(dom).querySelector('.data-table__settings-item[data-column-id="role"]')).not.toBeNull();
  });

  it("keeps the scroll buttons rendered but hidden while nothing is off the edge", () => {
    build({});
    const { dom } = mount();
    const pair = dom.querySelector<HTMLElement>(".data-table__scroll-buttons");
    expect(pair).not.toBeNull();
    expect(pair?.hidden).toBe(true);
  });
});
