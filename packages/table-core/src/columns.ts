/**
 * The column model: reading our `meta` off a column, and translating the parts
 * of it that TanStack owns (sizing) into the shape TanStack expects.
 */
import type { ColumnDef, RowData } from "@tanstack/table-core";
import { observeResizeInFrames } from "./frame.js";
import type { StickyPosition } from "./props.js";
import { DEFAULT_COLUMN_WIDTH, MAX_COLUMN_WIDTH, MIN_COLUMN_WIDTH } from "./styles.js";
import type {
  TableAlign,
  TableColumn,
  TableColumnInstance,
  TableColumnMeta,
  TableInstance,
} from "./types.js";
import type { UioTableFeatures } from "./config.js";

/** The selection checkbox column. Reserved — do not use as a data column id. */
export const SELECTION_COLUMN_ID = "__select";
/** The trailing row-actions column. Reserved. */
export const ACTIONS_COLUMN_ID = "__actions";

const RESERVED = new Set<string>([SELECTION_COLUMN_ID, ACTIONS_COLUMN_ID]);

export function isReservedColumn(id: string): boolean {
  return RESERVED.has(id);
}

/**
 * The id TanStack will assign, without needing a built table to ask.
 *
 * This has to match `createColumn`'s derivation exactly, and the surprising
 * part is the dot: `accessorKey: "owner.team"` reaches nested data, but the
 * column's *id* is `owner_team`. Getting that wrong is silent and total — the
 * column is simply never found, so `meta.primary` stops marking a row header
 * and `meta.filter` produces a filter that matches nothing and offers no
 * values.
 */
export function columnId<T extends RowData>(def: TableColumn<T>): string {
  const candidate = def as { id?: string; accessorKey?: string | number; header?: unknown };
  if (candidate.id !== undefined) return String(candidate.id);
  if (candidate.accessorKey !== undefined) {
    return String(candidate.accessorKey).replaceAll(".", "_");
  }
  // TanStack's last resort, and the reason a header-only column still works.
  return typeof candidate.header === "string" ? candidate.header : "";
}

export function metaOf<T extends RowData>(
  def: ColumnDef<UioTableFeatures, T, any> | undefined,
): TableColumnMeta<T> | undefined {
  return def?.meta as TableColumnMeta<T> | undefined;
}

export function alignOf<T extends RowData>(
  def: ColumnDef<UioTableFeatures, T, any> | undefined,
): TableAlign {
  return metaOf(def)?.align ?? "start";
}

/**
 * The identifying column — row header, pinned on mobile, card title.
 *
 * The first one wins if several are marked, rather than throwing: a table that
 * renders with a slightly wrong row header is a better failure than a table that
 * does not render.
 */
export function primaryColumnId<T extends RowData>(
  columns: readonly TableColumn<T>[],
): string | undefined {
  for (const def of columns) if (metaOf(def)?.primary) return columnId(def);
  return undefined;
}

/**
 * Card-mode field order: `meta.priority` ascending, column order as the
 * tiebreak, primary column excluded (it is the card title).
 */
export function cardFieldOrder<T extends RowData>(columns: readonly TableColumn<T>[]): string[] {
  const primary = primaryColumnId(columns);
  return columns
    .map((def, index) => ({ id: columnId(def), index, priority: metaOf(def)?.priority }))
    .filter((entry) => entry.id !== primary && !isReservedColumn(entry.id))
    .sort((a, b) => {
      const pa = a.priority ?? Number.MAX_SAFE_INTEGER;
      const pb = b.priority ?? Number.MAX_SAFE_INTEGER;
      return pa - pb || a.index - b.index;
    })
    .map((entry) => entry.id);
}

/**
 * Copies `meta.width` / `minWidth` / `maxWidth` onto TanStack's `size` /
 * `minSize` / `maxSize`.
 *
 * Both spellings exist because sizing is TanStack state (it has to be, for
 * resize to work) while everything else about a column is ours. Consumers write
 * one vocabulary; this is where it meets the other.
 */
export function normalizeColumns<T extends RowData>(
  columns: readonly TableColumn<T>[],
): TableColumn<T>[] {
  return columns.map((def) => {
    const meta = metaOf(def);
    if (!meta) return def;
    const sized = def as TableColumn<T> & { size?: number; minSize?: number; maxSize?: number };
    return {
      ...def,
      size: sized.size ?? meta.width ?? DEFAULT_COLUMN_WIDTH,
      minSize: sized.minSize ?? meta.minWidth ?? MIN_COLUMN_WIDTH,
      maxSize: sized.maxSize ?? meta.maxWidth ?? MAX_COLUMN_WIDTH,
    };
  });
}

/** Columns the visibility menu should offer. */
export function toggleableColumns<T extends RowData>(
  columns: readonly TableColumnInstance<T>[],
): TableColumnInstance<T>[] {
  return columns.filter(
    (column) =>
      column.getCanHide() &&
      !isReservedColumn(column.id) &&
      !metaOf(column.columnDef)?.hideFromViewOptions,
  );
}

/**
 * Where a pinned column sits, and whether it is the one that draws the edge
 * shadow.
 *
 * TanStack reports `getStart("start")` / `getAfter("end")` against the pinned
 * group, which is exactly the sticky offset — no accumulation of our own. The
 * edge is the innermost pinned column: the last on the start side, the first on
 * the end side.
 *
 * The vocabulary changes here and only here. TanStack v9 pins to `start`/`end`;
 * this design system's `meta.sticky` and its edge classes say `left`/`right`,
 * meaning the line's start and end. The offsets are logical
 * (`inset-inline-start`/`-end`), so under `dir="rtl"` a `left` column pins to
 * the right edge without either vocabulary changing.
 */
export function stickyPositionOf<T extends RowData>(
  table: TableInstance<T>,
  column: TableColumnInstance<T>,
): StickyPosition | undefined {
  const pinned = column.getIsPinned();
  if (pinned !== "start" && pinned !== "end") return undefined;
  const side = pinned === "start" ? "left" : "right";
  const group = pinned === "start" ? table.getStartLeafColumns() : table.getEndLeafColumns();
  const index = group.findIndex((other) => other.id === column.id);
  return {
    side,
    offset: pinned === "start" ? column.getStart("start") : column.getAfter("end"),
    last: pinned === "start" ? index === group.length - 1 : index === 0,
  };
}

/**
 * Room a cell's content keeps however wide its padding grows: a selection
 * checkbox or row-actions button, or a data column's first few characters.
 * `MIN_COLUMN_WIDTH` is `MIN_CELL_CONTENT` plus the `md` padding.
 */
export const MIN_CONTROL_CONTENT = 24;
export const MIN_CELL_CONTENT = 40;
/**
 * The widest a header's own label may push its column. Past this a long header
 * truncates, as it always has, rather than widening the table without limit.
 */
export const MAX_HEADER_FLOOR = DEFAULT_COLUMN_WIDTH;

/** What `floorColumns` needs from the rendered table. */
export interface CellMetrics {
  /** A cell's horizontal padding, each side, in pixels. */
  paddingX: number;
  /** Each column's header content at its natural width (label, gap, sort icon), by column id. */
  headers: Record<string, number>;
}

/** A column's narrowest width at a cell padding of `paddingX` on each side. */
export function columnFloor(columnIdValue: string, paddingX: number, header = 0): number {
  if (isReservedColumn(columnIdValue)) return Math.ceil(2 * paddingX + MIN_CONTROL_CONTENT);
  const content = Math.max(MIN_CELL_CONTENT, Math.min(header, MAX_HEADER_FLOOR));
  return Math.ceil(2 * paddingX + content);
}

/**
 * Raises every column's `minSize` (and `size` and `maxSize` with it) to what its
 * content needs at the table's actual cell padding, and to its header whole.
 *
 * Column widths are pixels chosen at the default spacing, but the padding (and
 * the gap before a sort arrow) comes from spacing tokens a theme can scale up,
 * and at a large size or a scaled theme it ate the content: a header read "O..",
 * and the selection checkbox was cut in half. Floored here, the table grows and
 * scrolls sideways instead. It goes through TanStack's own `minSize` because
 * `getSize()` clamps to it and `getStart()` sums those clamped sizes, so the
 * pinned columns' sticky offsets stay in step with the widths. `metrics` is
 * measured from the rendered table; before there is one it is undefined and the
 * columns pass through.
 */
export function floorColumns<T extends RowData>(
  columns: readonly TableColumn<T>[],
  metrics: CellMetrics | undefined,
): TableColumn<T>[] {
  if (!metrics || !(metrics.paddingX > 0)) return [...columns];
  return columns.map((def) => {
    const id = columnId(def);
    const floor = columnFloor(id, metrics.paddingX, metrics.headers[id]);
    const sized = def as TableColumn<T> & { size?: number; minSize?: number; maxSize?: number };
    // Both vocabularies, as `normalizeColumns` reads them, so a `meta.minWidth`
    // above the floor survives the TanStack field this sets.
    const meta = metaOf(def);
    const min = sized.minSize ?? meta?.minWidth ?? MIN_COLUMN_WIDTH;
    if (min >= floor) return def;
    return {
      ...def,
      minSize: floor,
      size: Math.max(sized.size ?? meta?.width ?? DEFAULT_COLUMN_WIDTH, floor),
      maxSize: Math.max(sized.maxSize ?? meta?.maxWidth ?? MAX_COLUMN_WIDTH, floor),
    };
  });
}

/**
 * A label's text at its full width, in fractional pixels, or 0 where there is no
 * layout to ask. A range over the text measures the text itself, which keeps its
 * whole width under an ellipsis, so it reads past the truncation.
 */
function textWidth(label: HTMLElement): number {
  const doc = label.ownerDocument;
  if (!doc || typeof doc.createRange !== "function") return 0;
  const range = doc.createRange();
  range.selectNodeContents(label);
  const width =
    typeof range.getBoundingClientRect === "function" ? range.getBoundingClientRect().width : 0;
  range.detach?.();
  return Number.isFinite(width) ? width : 0;
}

const rectWidth = (element: HTMLElement): number =>
  typeof element.getBoundingClientRect === "function" ? element.getBoundingClientRect().width : 0;

/**
 * A header's content at its natural width: the inner wrapper with the label's
 * shortfall added back. Read in fractional pixels as well as whole ones, and the
 * larger kept. `scrollWidth` and `clientWidth` round, so a label 63.4px wide read
 * as 63, the floor came out 0.4px short, and the header showed "Stat…".
 */
function headerWidth(inner: HTMLElement, label: HTMLElement): number {
  const whole = inner.scrollWidth + label.scrollWidth - label.clientWidth;
  const text = textWidth(label);
  const box = rectWidth(inner);
  // No layout (a DOM without one), or a transformed ancestor scaling the
  // rects but not the whole-pixel sizes: keep to the whole-pixel reading.
  if (!(text > 0) || Math.abs(box - inner.offsetWidth) > 1) return whole;
  const fractional = box + Math.max(0, text - rectWidth(label));
  return Math.max(whole, fractional);
}

/**
 * The cells' padding and each header's natural width, read from the rendered
 * table in `root`, or undefined when there is no cell yet (card mode, or before
 * the first render). Widths round up to whole pixels, never down, so a floor is
 * never a fraction too narrow for its header.
 */
export function measureCells(root: Element | null | undefined): CellMetrics | undefined {
  const cell = root?.querySelector(".data-table__head-cell, .data-table__cell");
  if (!root || !cell || typeof getComputedStyle !== "function") return undefined;
  const style = getComputedStyle(cell);
  const paddingX = parseFloat(style.paddingInlineStart || style.paddingLeft);
  if (!Number.isFinite(paddingX) || paddingX <= 0) return undefined;
  const headers: Record<string, number> = {};
  for (const th of root.querySelectorAll<HTMLElement>(".data-table__head-cell[data-column-id]")) {
    const inner = th.querySelector<HTMLElement>(".data-table__head-inner");
    const label = th.querySelector<HTMLElement>(".data-table__head-label");
    if (!inner || !label) continue;
    // Less a hair of float noise, so a width that is whole already stays put.
    headers[th.dataset.columnId!] = Math.ceil(headerWidth(inner, label) - 0.001);
  }
  return { paddingX, headers };
}

/**
 * Calls `onChange` with the table's cell metrics now and whenever they change.
 * Observed through the header row's size, which changes with the padding (a
 * theme's spacing scale moves its height too) and the type, and the root's.
 * A web font that loads after the first measure changes the labels' widths but
 * neither of those sizes, so the metrics are read again once the document's
 * fonts are ready and whenever more of them finish loading. A resize is read in
 * the next animation frame, once however many arrive before it.
 * Returns the cleanup.
 */
export function watchCells(
  root: Element,
  onChange: (metrics: CellMetrics | undefined) => void,
): () => void {
  let last: string | undefined;
  let first = true;
  const read = () => {
    const next = measureCells(root);
    const key = JSON.stringify(next ?? null);
    if (!first && key === last) return;
    first = false;
    last = key;
    onChange(next);
  };
  let live = true;
  const reread = () => {
    if (live) read();
  };
  read();
  const fonts = root.ownerDocument?.fonts;
  fonts?.ready?.then(reread, () => {});
  fonts?.addEventListener?.("loadingdone", reread);
  // Not in the observer's callback (see ./frame). The first reading above
  // stays synchronous.
  const observer = observeResizeInFrames(reread);
  observer?.observe(root);
  const head = root.querySelector("thead");
  if (head) observer?.observe(head);
  return () => {
    live = false;
    observer?.disconnect();
    fonts?.removeEventListener?.("loadingdone", reread);
  };
}
