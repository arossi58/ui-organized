import { describe, expect, it } from "vitest";
import {
  columnFloor,
  floorColumns,
  MIN_CELL_CONTENT,
  MAX_HEADER_FLOOR,
  MIN_CONTROL_CONTENT,
  SELECTION_COLUMN_ID,
} from "./columns.js";
import { MIN_COLUMN_WIDTH } from "./styles.js";
import type { TableColumn } from "./types.js";

type Row = { id: string };

describe("floorColumns", () => {
  it("passes the columns through until a padding is measured", () => {
    const columns: TableColumn<Row>[] = [{ accessorKey: "id", size: 80 }];
    expect(floorColumns(columns, undefined)).toEqual(columns);
  });

  it("keeps a column's content room when the padding grows", () => {
    // 21px a side, as a scaled-up theme's `lg` table measured: an 80px Order
    // column had 38px left for "Order" and its sort arrow.
    const [order] = floorColumns<Row>([{ accessorKey: "id", size: 80 }], {
      paddingX: 21,
      headers: {},
    });
    expect(order).toMatchObject({ minSize: 42 + MIN_CELL_CONTENT, size: 42 + MIN_CELL_CONTENT });
  });

  it("widens the fixed selection column, max with it, to hold its checkbox", () => {
    const [select] = floorColumns<Row>(
      [{ id: SELECTION_COLUMN_ID, size: 48, minSize: 48, maxSize: 48 }],
      { paddingX: 16, headers: {} },
    );
    expect(select).toMatchObject({ minSize: 56, size: 56, maxSize: 56 });
    expect(columnFloor(SELECTION_COLUMN_ID, 16)).toBe(32 + MIN_CONTROL_CONTENT);
  });

  it("leaves a column alone when it's already wide enough, and keeps meta.minWidth", () => {
    const wide: TableColumn<Row> = { accessorKey: "id", size: 200, meta: { minWidth: 120 } };
    expect(floorColumns([wide], { paddingX: 12, headers: {} })[0]).toBe(wide);
  });

  it("keeps a header whole, up to MAX_HEADER_FLOOR", () => {
    // "Order" (33px), an 8px gap and the 14px sort icon, at 24px padding.
    const [order, long] = floorColumns<Row>(
      [
        { accessorKey: "id", size: 80 },
        { id: "long", size: 80 },
      ],
      { paddingX: 24, headers: { id: 55, long: 900 } },
    );
    expect(order).toMatchObject({ minSize: 48 + 55 });
    expect(long).toMatchObject({ minSize: 48 + MAX_HEADER_FLOOR });
  });

  it("matches MIN_COLUMN_WIDTH at the md padding", () => {
    expect(columnFloor("name", 12)).toBe(MIN_COLUMN_WIDTH);
  });
});
