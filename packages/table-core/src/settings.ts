/**
 * The column settings drawer: which columns it lists, in what order, and what
 * each row of it can do.
 *
 * One list, three jobs — show or hide a column, move it, size it — and each of
 * the last two only when the table allows it. Kept here so all four adapters
 * list the same columns in the same order and say the same words about them;
 * the adapters own the markup and the gestures.
 *
 * Moves reuse `stepColumn` and `dropColumn` from ./reorder with the predicate
 * `settingsMovable` returns. The header's predicate refuses hidden columns,
 * because a header step has to be a step the user can see. The drawer lists
 * hidden columns too, and moving one is exactly as visible there as moving any
 * other row.
 */
import type { RowData } from "@tanstack/table-core";
import { toggleableColumns } from "./columns.js";
import { resizeStep, type ResizeBounds } from "./resize.js";
import { SETTINGS_WIDTH_STEP } from "./styles.js";
import type { TableColumnInstance, TableInstance } from "./types.js";

export interface ColumnSettingsItem {
  id: string;
  label: string;
  visible: boolean;
  /** Pinned columns are placed by pinning, not by order, so they keep their row. */
  pinned: boolean;
  /** Has a grip: reordering is on, the table is not in card mode, and the column is not pinned. */
  canMove: boolean;
  /** Has width controls: resizing is on for this column and the table is not in card mode. */
  canResize: boolean;
  width: number;
  min: number;
  max: number;
}

export interface ColumnSettingsOptions {
  reorderable: boolean;
  resizable: boolean;
  /**
   * Card mode. A card's fields follow `cardFieldOrder` (definition order and
   * `meta.priority`), not `columnOrder`, and cards have no widths — so in card
   * mode the drawer is visibility only.
   */
  cards: boolean;
}

/** What a row's header reads as. A header written as a function reads as its id. */
export function columnSettingsLabel<T extends RowData>(column: TableColumnInstance<T>): string {
  const header = column.columnDef.header;
  return typeof header === "string" ? header : column.id;
}

/**
 * The drawer's rows, in the order the columns appear on screen: start-pinned
 * (in pinning order), then the rest in `order`, then end-pinned. `order` is the
 * full current order (`currentColumnOrder`), which the adapter already has.
 *
 * Filtered exactly as the old visibility menu was (`toggleableColumns`): the
 * table's own columns and `hideFromViewOptions` columns are not listed, and so
 * can never be moved from here either.
 */
export function columnSettingsItems<T extends RowData>(
  table: TableInstance<T>,
  order: readonly string[],
  options: ColumnSettingsOptions,
): ColumnSettingsItem[] {
  const listed = new Set(toggleableColumns(table.getAllLeafColumns()).map((column) => column.id));
  const start = table.getStartLeafColumns();
  const end = table.getEndLeafColumns();
  const pinnedIds = new Set([...start, ...end].map((column) => column.id));

  const centre: TableColumnInstance<T>[] = [];
  for (const id of order) {
    if (pinnedIds.has(id)) continue;
    const column = table.getColumn(id);
    if (column) centre.push(column);
  }

  return [...start, ...centre, ...end]
    .filter((column) => listed.has(column.id))
    .map((column) => {
      const pinned = pinnedIds.has(column.id);
      const width = column.getSize();
      return {
        id: column.id,
        label: columnSettingsLabel(column),
        visible: column.getIsVisible(),
        pinned,
        canMove: options.reorderable && !options.cards && !pinned,
        canResize: options.resizable && !options.cards && column.getCanResize(),
        width,
        min: column.columnDef.minSize ?? 0,
        max: column.columnDef.maxSize ?? width,
      };
    });
}

/** The predicate to hand `stepColumn` / `dropColumn` for a move made from the drawer. */
export function settingsMovable(items: readonly ColumnSettingsItem[]): (id: string) => boolean {
  const movable = new Set(items.filter((item) => item.canMove).map((item) => item.id));
  return (id) => movable.has(id);
}

/** One press of "Narrower" (-1) or "Wider" (1), clamped to the column's bounds. */
export function settingsWidthStep(bounds: ResizeBounds, direction: -1 | 1): number {
  return resizeStep(bounds, direction * SETTINGS_WIDTH_STEP);
}

/** A measured content width, rounded up and clamped to the column's bounds. */
export function settingsFitWidth(measured: number, bounds: Pick<ResizeBounds, "min" | "max">): number {
  return resizeStep({ width: Math.ceil(measured), min: bounds.min, max: bounds.max }, 0);
}

/**
 * What a width typed into a row's field means: a whole number of pixels, clamped
 * to the column's bounds. A trailing "px" is allowed, since that is how the value
 * reads aloud and how people type it. `null` for anything that is not a number,
 * which the adapter answers by putting the current width back in the field.
 */
export function parseSettingsWidth(
  text: string,
  bounds: Pick<ResizeBounds, "min" | "max">,
): number | null {
  const trimmed = text.trim().replace(/\s*px$/i, "");
  if (trimmed === "" || !/^\d+(\.\d+)?$/.test(trimmed)) return null;
  return resizeStep({ width: Math.round(Number(trimmed)), min: bounds.min, max: bounds.max }, 0);
}

/**
 * Reset: every column back to how the table was configured — the visibility it
 * was given (`defaultColumnVisibility`), definition order, and each column's own
 * width. Pinning is not touched; it comes from `meta.sticky`, not from here.
 *
 * Visibility is set rather than reset, because each adapter seeds its
 * visibility state from `defaultColumnVisibility` itself, and TanStack's
 * `resetColumnVisibility()` knows only its own initial state, which is empty —
 * so it would show every column rather than restore the defaults.
 */
export function resetColumnSettings<T extends RowData>(
  table: TableInstance<T>,
  defaultVisibility: Readonly<Record<string, boolean>> | undefined,
): void {
  table.setColumnVisibility({ ...(defaultVisibility ?? {}) });
  table.setColumnOrder([]);
  table.setColumnSizing({});
}

// ─── Words ───────────────────────────────────────────────────────────────────
// Shared so four libraries say the same thing, seen or heard.

export const SETTINGS_MOVE_HINT = "Press the up or down arrow key to move this column.";

export function settingsMoveLabel(label: string): string {
  return `Move ${label}`;
}

/**
 * The width row's names. `fit` starts with the button's visible text, "Auto", so
 * a voice-control user can say what they see (WCAG 2.5.3).
 */
export function settingsWidthLabels(label: string): {
  group: string;
  narrower: string;
  wider: string;
  input: string;
  fit: string;
} {
  return {
    group: `${label} width`,
    narrower: `Make ${label} narrower`,
    wider: `Make ${label} wider`,
    input: `${label} width in pixels`,
    fit: `Auto width for ${label}`,
  };
}

/** Announced after a move: where the row is now, out of how many. */
export function settingsMoveAnnouncement(
  items: readonly Pick<ColumnSettingsItem, "id" | "label">[],
  id: string,
): string {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return "";
  return `${items[index]!.label}, position ${index + 1} of ${items.length}`;
}

/** Announced after a width change. */
export function settingsWidthAnnouncement(label: string, width: number): string {
  return `${label}, ${width} pixels wide`;
}

/**
 * What the drawer's live region last had to say, as state rather than text: the
 * adapter stores which row changed and how, and the words are derived from the
 * rows as they render — so a move is announced with the position the row has
 * *after* the move, without the adapter computing the new list itself.
 */
export type SettingsAnnouncement =
  | { kind: "move" | "width"; id: string }
  | { kind: "reset" }
  | null;

export const SETTINGS_RESET_ANNOUNCEMENT = "Columns reset to their defaults";

export function settingsAnnouncementText(
  items: readonly ColumnSettingsItem[],
  announcement: SettingsAnnouncement,
): string {
  if (!announcement) return "";
  if (announcement.kind === "reset") return SETTINGS_RESET_ANNOUNCEMENT;
  if (announcement.kind === "move") return settingsMoveAnnouncement(items, announcement.id);
  const item = items.find((candidate) => candidate.id === announcement.id);
  return item ? settingsWidthAnnouncement(item.label, item.width) : "";
}
