import { describe, expect, it } from "vitest";
import { SELECTION_COLUMN_ID } from "./columns.js";
import { currentColumnOrder, dropColumn, dropSideAtY, stepColumn } from "./reorder.js";
import {
  SETTINGS_RESET_ANNOUNCEMENT,
  columnSettingsItems,
  parseSettingsWidth,
  resetColumnSettings,
  settingsAnnouncementText,
  settingsFitWidth,
  settingsMovable,
  settingsWidthLabels,
  settingsWidthStep,
  type ColumnSettingsOptions,
} from "./settings.js";
import { SETTINGS_WIDTH_STEP } from "./styles.js";
import type { TableInstance } from "./types.js";

/**
 * The handful of table and column methods `columnSettingsItems` reads, over a
 * fixed column set. Building a real v9 table needs a framework's reactivity
 * binding, which is exactly what this package must not take.
 */
interface FakeColumnDef {
  id: string;
  header: unknown;
  size?: number;
  minSize?: number;
  maxSize?: number;
  resizable?: boolean;
  hideFromViewOptions?: boolean;
}

const DEFS: FakeColumnDef[] = [
  { id: SELECTION_COLUMN_ID, header: "" },
  { id: "name", header: "Name", size: 200, minSize: 120, maxSize: 400 },
  { id: "email", header: "Email" },
  { id: "role", header: "Role", resizable: false },
  { id: "team", header: () => "Team" },
  { id: "secret", header: "Secret", hideFromViewOptions: true },
];

const ALL_IDS = DEFS.map((def) => def.id);

type Row = Record<string, unknown>;

function tableWith(
  state: { pinned?: { start?: string[]; end?: string[] }; hidden?: string[] } = {},
): TableInstance<Row> {
  const hidden = new Set(state.hidden ?? []);
  const columns = DEFS.map((def) => ({
    id: def.id,
    columnDef: {
      header: def.header,
      minSize: def.minSize ?? 64,
      maxSize: def.maxSize ?? 800,
      meta: def.hideFromViewOptions ? { hideFromViewOptions: true } : undefined,
    },
    getCanHide: () => true,
    getIsVisible: () => !hidden.has(def.id),
    getSize: () => def.size ?? 160,
    getCanResize: () => def.resizable ?? true,
  }));
  const byId = (id: string) => columns.find((column) => column.id === id);
  const pick = (ids: string[] = []) => ids.map(byId).filter(Boolean);
  return {
    getAllLeafColumns: () => columns,
    getStartLeafColumns: () => pick(state.pinned?.start),
    getEndLeafColumns: () => pick(state.pinned?.end),
    getColumn: byId,
  } as unknown as TableInstance<Row>;
}

const ALL_ON: ColumnSettingsOptions = { reorderable: true, resizable: true, cards: false };

describe("columnSettingsItems", () => {
  it("lists the toggleable columns in on-screen order, without the table's own or hidden-from-options ones", () => {
    const table = tableWith();
    const order = currentColumnOrder(["email", "name"], ALL_IDS);
    expect(columnSettingsItems(table, order, ALL_ON).map((item) => item.id)).toEqual([
      "email",
      "name",
      "role",
      "team",
    ]);
  });

  it("puts start-pinned columns first and end-pinned last, whatever the order says", () => {
    const table = tableWith({ pinned: { start: ["team"], end: ["name"] } });
    const items = columnSettingsItems(table, ALL_IDS, ALL_ON);
    expect(items.map((item) => item.id)).toEqual(["team", "email", "role", "name"]);
    expect(items.find((item) => item.id === "team")).toMatchObject({ pinned: true, canMove: false });
    expect(items.find((item) => item.id === "email")).toMatchObject({ pinned: false, canMove: true });
  });

  it("keeps hidden columns in the list, unticked and still movable", () => {
    const table = tableWith({ hidden: ["email"] });
    const email = columnSettingsItems(table, ALL_IDS, ALL_ON).find((item) => item.id === "email");
    expect(email).toMatchObject({ visible: false, canMove: true });
  });

  it("reads a function header as the column id", () => {
    const table = tableWith();
    const labels = columnSettingsItems(table, ALL_IDS, ALL_ON).map((item) => item.label);
    expect(labels).toEqual(["Name", "Email", "Role", "team"]);
  });

  it("carries each column's width and bounds, and offers no width controls where resizing is off", () => {
    const table = tableWith();
    const items = columnSettingsItems(table, ALL_IDS, ALL_ON);
    expect(items[0]).toMatchObject({ id: "name", width: 200, min: 120, max: 400, canResize: true });
    expect(items.find((item) => item.id === "role")).toMatchObject({ canResize: false });
  });

  it("offers neither grips nor widths when the table does not allow them, or in card mode", () => {
    const table = tableWith();
    const off = columnSettingsItems(table, ALL_IDS, { reorderable: false, resizable: false, cards: false });
    expect(off.some((item) => item.canMove || item.canResize)).toBe(false);
    const cards = columnSettingsItems(table, ALL_IDS, { ...ALL_ON, cards: true });
    expect(cards.some((item) => item.canMove || item.canResize)).toBe(false);
  });
});

describe("moves made from the drawer", () => {
  const table = tableWith({ pinned: { end: ["team"] } });
  const items = columnSettingsItems(table, ALL_IDS, ALL_ON);
  const movable = settingsMovable(items);

  it("step past the table's own column, a hidden-from-options one and a pinned one", () => {
    // Down from "role": the next movable neighbour is nothing — "team" is pinned
    // and "secret" is not listed.
    expect(stepColumn(ALL_IDS, "role", 1, movable)).toEqual(ALL_IDS);
    // Up from "name": the selection column is the table's own.
    expect(stepColumn(ALL_IDS, "name", -1, movable)).toEqual(ALL_IDS);
    expect(stepColumn(ALL_IDS, "name", 1, movable)).toEqual([
      SELECTION_COLUMN_ID,
      "email",
      "name",
      "role",
      "team",
      "secret",
    ]);
  });

  it("move hidden columns as readily as visible ones", () => {
    const hiddenTable = tableWith({ hidden: ["email"] });
    const hiddenMovable = settingsMovable(columnSettingsItems(hiddenTable, ALL_IDS, ALL_ON));
    expect(hiddenMovable("email")).toBe(true);
    expect(stepColumn(ALL_IDS, "email", -1, hiddenMovable)).toEqual([
      SELECTION_COLUMN_ID,
      "email",
      "name",
      "role",
      "team",
      "secret",
    ]);
  });

  it("drop a row beside another, leaving the unlisted columns where they were", () => {
    expect(dropColumn(ALL_IDS, "role", "name", "before")).toEqual([
      SELECTION_COLUMN_ID,
      "role",
      "name",
      "email",
      "team",
      "secret",
    ]);
  });
});

describe("dropSideAtY", () => {
  it("lands before in the top half and after in the bottom half", () => {
    const rect = { top: 100, height: 40 };
    expect(dropSideAtY(110, rect)).toBe("before");
    expect(dropSideAtY(130, rect)).toBe("after");
  });
});

describe("widths", () => {
  const bounds = { width: 200, min: 120, max: 400 };

  it("steps by the drawer's step and stops at the bounds", () => {
    expect(settingsWidthStep(bounds, 1)).toBe(200 + SETTINGS_WIDTH_STEP);
    expect(settingsWidthStep(bounds, -1)).toBe(200 - SETTINGS_WIDTH_STEP);
    expect(settingsWidthStep({ ...bounds, width: 390 }, 1)).toBe(400);
    expect(settingsWidthStep({ ...bounds, width: 130 }, -1)).toBe(120);
  });

  it("rounds a measured fit up and clamps it", () => {
    expect(settingsFitWidth(150.2, bounds)).toBe(151);
    expect(settingsFitWidth(40, bounds)).toBe(120);
    expect(settingsFitWidth(900, bounds)).toBe(400);
  });

  it("reads a typed width as whole pixels, with or without its unit, clamped", () => {
    expect(parseSettingsWidth("240", bounds)).toBe(240);
    expect(parseSettingsWidth(" 240px ", bounds)).toBe(240);
    expect(parseSettingsWidth("240 PX", bounds)).toBe(240);
    expect(parseSettingsWidth("240.6", bounds)).toBe(241);
    expect(parseSettingsWidth("10", bounds)).toBe(120);
    expect(parseSettingsWidth("9000", bounds)).toBe(400);
  });

  it("refuses typed text that is not a width, so the field can put the old one back", () => {
    for (const text of ["", "  ", "wide", "-50", "1e3", "12,5", "px"]) {
      expect(parseSettingsWidth(text, bounds)).toBeNull();
    }
  });

  it("names the Auto button by its visible text", () => {
    expect(settingsWidthLabels("Email").fit).toMatch(/^Auto\b/);
  });
});

describe("resetColumnSettings", () => {
  function recorder() {
    const calls: Record<string, unknown> = {};
    const table = {
      setColumnVisibility: (value: unknown) => (calls.visibility = value),
      setColumnOrder: (value: unknown) => (calls.order = value),
      setColumnSizing: (value: unknown) => (calls.sizing = value),
    } as unknown as TableInstance<Row>;
    return { table, calls };
  }

  it("restores the configured visibility, definition order and every column's own width", () => {
    const defaults = { role: false };
    const { table, calls } = recorder();
    resetColumnSettings(table, defaults);
    expect(calls).toEqual({ visibility: { role: false }, order: [], sizing: {} });
    // A copy: TanStack keeps what it is given, and the caller's defaults must
    // not become the table's mutable state.
    expect(calls.visibility).not.toBe(defaults);
  });

  it("shows every column when the table set no default visibility", () => {
    const { table, calls } = recorder();
    resetColumnSettings(table, undefined);
    expect(calls.visibility).toEqual({});
  });
});

describe("settingsAnnouncementText", () => {
  const table = tableWith();
  const items = columnSettingsItems(table, ALL_IDS, ALL_ON);

  it("says where a moved row is now, out of how many", () => {
    expect(settingsAnnouncementText(items, { kind: "move", id: "email" })).toBe(
      "Email, position 2 of 4",
    );
  });

  it("says how wide a resized column is", () => {
    expect(settingsAnnouncementText(items, { kind: "width", id: "name" })).toBe(
      "Name, 200 pixels wide",
    );
  });

  it("says the reset happened", () => {
    expect(settingsAnnouncementText(items, { kind: "reset" })).toBe(SETTINGS_RESET_ANNOUNCEMENT);
  });

  it("says nothing before anything has changed", () => {
    expect(settingsAnnouncementText(items, null)).toBe("");
  });
});
