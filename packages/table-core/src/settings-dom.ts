/**
 * The column settings drawer's DOM work: where it sits, the drag that reorders
 * its rows, and the measurement behind "Auto".
 *
 * Framework-free like ./motion — plain elements and events, nothing any one
 * adapter's reactivity has to own — so the four libraries attach the same
 * behaviour instead of writing it four times.
 */
import { dropSideAtY, type DropSide } from "./reorder.js";

const ROOT = ".data-table";
const TOOLBAR = ".data-table__toolbar";
/** The table's body: the bordered grid in table mode, the card list in card mode. */
const FRAME = ":scope > .data-table__viewport, :scope > .data-table__cards";
const ITEM = ".data-table__settings-item";

// ─── Position ────────────────────────────────────────────────────────────────

/**
 * Lay the drawer over the table's body: the same top and height as the bordered
 * grid (or the card list, in card mode), against its right edge. The toolbar,
 * the filter chips and the pagination stay uncovered, so the settings button
 * that toggles the drawer is always in reach.
 *
 * The drawer is absolutely positioned against `.data-table` and lives in the
 * toolbar's DOM, so where the body sits has to be measured: it moves whenever
 * the toolbar wraps or the filter row appears, and it is a different element
 * after a switch between table and card mode. Written as inline custom
 * properties the adapters never render themselves, so a re-render cannot
 * clobber them. Observed while mounted, not only while open, so the first frame
 * of an opening drawer is already in place.
 *
 * With no body to cover (it has not rendered yet), the drawer falls back to the
 * space under the toolbar.
 */
export function trackSettingsInset(panel: HTMLElement): () => void {
  const root = panel.closest<HTMLElement>(ROOT);
  if (!root) return () => {};
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => write());
  let frame: HTMLElement | null = null;

  const write = () => {
    const next = root.querySelector<HTMLElement>(FRAME);
    if (next !== frame) {
      if (frame) observer?.unobserve(frame);
      if (next) observer?.observe(next);
      frame = next;
    }
    let top: number;
    let height: number;
    if (frame) {
      // Layout boxes, not screen rects. A transformed ancestor (the home page's
      // hero scales its whole mockup) scales every rect, but not the CSS pixels
      // the drawer is sized in, so a rect-measured drawer came out short by the
      // scale. The root is the frame's offsetParent (it is `position: relative`
      // and the frame is its child), so `offsetTop` counts from the root's
      // padding edge, which is where the drawer's own `top` counts from.
      height = frame.offsetHeight;
      if (frame.offsetParent === root) {
        top = frame.offsetTop;
      } else {
        const box = root.getBoundingClientRect();
        const scale = root.offsetHeight > 0 ? box.height / root.offsetHeight || 1 : 1;
        top = (frame.getBoundingClientRect().top - box.top) / scale - root.clientTop;
      }
    } else {
      const toolbar = panel.closest<HTMLElement>(TOOLBAR);
      const gap = Number.parseFloat(getComputedStyle(root).rowGap) || 0;
      top = toolbar ? toolbar.offsetTop + toolbar.offsetHeight + gap : 0;
      height = root.clientHeight - top;
    }
    panel.style.setProperty("--data-table-settings-top", `${Math.round(top)}px`);
    panel.style.setProperty("--data-table-settings-height", `${Math.max(0, Math.round(height))}px`);
  };

  write();
  // Guarded for jsdom and SSR, as `watchWidth` is. The root's own size changes
  // whenever anything above or around the body does, which is also when a mode
  // switch swaps the body element — so each write re-finds it.
  if (!observer) return () => {};
  observer.observe(root);
  return () => observer.disconnect();
}

// ─── Focus ───────────────────────────────────────────────────────────────────

/**
 * The button that opens `panel` — whichever element names it in
 * `aria-controls`. Found rather than referenced: the design system's buttons
 * do not hand a DOM ref back in every framework, and this is the attribute the
 * trigger has to carry anyway.
 */
export function settingsTriggerOf(panel: HTMLElement | null): HTMLElement | null {
  if (!panel?.id) return null;
  for (const element of panel.ownerDocument.querySelectorAll<HTMLElement>("[aria-controls]")) {
    if (element.getAttribute("aria-controls") === panel.id) return element;
  }
  return null;
}

/**
 * Move focus into a drawer that has just opened: its first column's checkbox,
 * which is what the drawer is for. The panel itself when the list is empty.
 */
export function focusSettings(panel: HTMLElement | null): void {
  if (!panel) return;
  // Two queries, not one selector list: a list matches in document order, and a
  // reorderable row's grip comes before its checkbox.
  const list = panel.querySelector<HTMLElement>(".data-table__settings-list");
  const first =
    list?.querySelector<HTMLElement>('input[type="checkbox"]') ??
    list?.querySelector<HTMLElement>("button");
  (first ?? panel).focus();
}

/** Focus a row's grip by column id — after a keyboard move re-renders the list. */
export function focusSettingsGrip(panel: HTMLElement | null, columnId: string): void {
  if (!panel) return;
  for (const item of panel.querySelectorAll<HTMLElement>(ITEM)) {
    if (item.dataset.columnId !== columnId) continue;
    item.querySelector<HTMLElement>(".data-table__settings-grip")?.focus();
    return;
  }
}

// ─── Drag to reorder ─────────────────────────────────────────────────────────

/** How far the pointer travels before a press on the grip becomes a drag. */
const DRAG_THRESHOLD = 4;
/** How close to the list's top or bottom edge the pointer scrolls it. */
const EDGE = 24;
const EDGE_STEP = 8;

export interface SettingsDragOptions {
  /**
   * The grip the press landed on. Passed in rather than read off
   * `event.currentTarget`, which under React's delegated events is the app
   * root, not the grip.
   */
  handle: HTMLElement;
  /** The `<ul>` holding the rows. */
  list: HTMLElement;
  /** The row being dragged. */
  sourceId: string;
  /** Whether a row can be dropped beside. Pinned rows cannot. */
  canDrop: (id: string) => boolean;
  /** Called once, on release over a valid row. Never on cancel. */
  onDrop: (targetId: string, side: DropSide) => void;
}

function itemsOf(list: HTMLElement): HTMLElement[] {
  return Array.from(list.querySelectorAll<HTMLElement>(ITEM));
}

/**
 * Start a drag from a `pointerdown` on a row's grip.
 *
 * Pointer events rather than HTML5 drag and drop: the drawer is the one place a
 * phone-sized table can reorder anything, and native drag does not start from a
 * touch in most mobile browsers. The pointer is captured on the grip, so the
 * drag keeps going wherever it wanders.
 *
 * While it runs, the source row carries `data-dragging` and the row it would
 * land beside carries `data-drop="before" | "after"` — set here, not rendered by
 * the adapter, the same attributes the header drag uses. Escape and
 * `pointercancel` end it without moving anything. Returns a function that
 * cancels it, for an adapter that unmounts mid-drag.
 */
export function startSettingsDrag(event: PointerEvent, options: SettingsDragOptions): () => void {
  if (event.button !== 0) return () => {};
  // No text selection, and no native drag of the grip itself.
  event.preventDefault();

  const { handle, list, sourceId, canDrop, onDrop } = options;
  const source = itemsOf(list).find((item) => item.dataset.columnId === sourceId);
  if (!source) return () => {};

  const startY = event.clientY;
  let dragging = false;
  let target: { element: HTMLElement; id: string; side: DropSide } | null = null;
  let done = false;

  try {
    handle.setPointerCapture(event.pointerId);
  } catch {
    // jsdom, or a pointer that is already gone.
  }

  const mark = (next: typeof target) => {
    if (target && (target.element !== next?.element || target.side !== next.side)) {
      target.element.removeAttribute("data-drop");
    }
    target = next;
    if (target) target.element.setAttribute("data-drop", target.side);
  };

  const hit = (clientY: number): typeof target => {
    const items = itemsOf(list).filter((item) => item !== source);
    if (items.length === 0) return null;
    // Past either end of the list lands at that end, so a drag that overshoots
    // the first or last row still means "first" or "last".
    let chosen: HTMLElement | undefined;
    let side: DropSide = "before";
    for (const item of items) {
      const rect = item.getBoundingClientRect();
      if (clientY < rect.top) {
        // Above the first row: before it. In the gap after an earlier row:
        // that row, "after", as the previous pass already set.
        if (!chosen) {
          chosen = item;
          side = "before";
        }
        break;
      }
      if (clientY <= rect.bottom) {
        chosen = item;
        side = dropSideAtY(clientY, rect);
        break;
      }
      chosen = item;
      side = "after";
    }
    const id = chosen?.dataset.columnId;
    if (!chosen || !id || !canDrop(id)) return null;
    return { element: chosen, id, side };
  };

  const onMove = (move: PointerEvent) => {
    if (!dragging) {
      if (Math.abs(move.clientY - startY) < DRAG_THRESHOLD) return;
      dragging = true;
      source.setAttribute("data-dragging", "");
      list.setAttribute("data-dragging", "");
    }
    const bounds = list.getBoundingClientRect();
    if (move.clientY < bounds.top + EDGE) list.scrollTop -= EDGE_STEP;
    else if (move.clientY > bounds.bottom - EDGE) list.scrollTop += EDGE_STEP;
    mark(hit(move.clientY));
  };

  const finish = (commit: boolean) => {
    if (done) return;
    done = true;
    handle.removeEventListener("pointermove", onMove);
    handle.removeEventListener("pointerup", onUp);
    handle.removeEventListener("pointercancel", onCancel);
    handle.removeEventListener("lostpointercapture", onCancel);
    window.removeEventListener("keydown", onKey, true);
    source.removeAttribute("data-dragging");
    list.removeAttribute("data-dragging");
    const landed = target;
    mark(null);
    if (commit && dragging && landed) onDrop(landed.id, landed.side);
  };

  const onUp = () => finish(true);
  const onCancel = () => finish(false);
  const onKey = (key: KeyboardEvent) => {
    if (key.key !== "Escape") return;
    // The drag owns this Escape — it must not also close the drawer.
    key.preventDefault();
    key.stopPropagation();
    finish(false);
  };

  handle.addEventListener("pointermove", onMove);
  handle.addEventListener("pointerup", onUp);
  handle.addEventListener("pointercancel", onCancel);
  handle.addEventListener("lostpointercapture", onCancel);
  window.addEventListener("keydown", onKey, true);
  return onCancel;
}

// ─── Fit to content ──────────────────────────────────────────────────────────

function horizontalChrome(element: HTMLElement): number {
  const style = getComputedStyle(element);
  return (
    (Number.parseFloat(style.paddingLeft) || 0) +
    (Number.parseFloat(style.paddingRight) || 0) +
    (Number.parseFloat(style.borderLeftWidth) || 0) +
    (Number.parseFloat(style.borderRightWidth) || 0)
  );
}

/**
 * Natural width of a body cell's content. A range over the contents measures
 * the text and inline elements as laid out, whether or not the cell clips them
 * — which `scrollWidth` cannot, since it never reports less than the cell's own
 * width, and "Auto" has to be able to make a column narrower too.
 */
function cellNeeds(cell: HTMLElement): number {
  if (!cell.firstChild) return horizontalChrome(cell);
  const range = cell.ownerDocument.createRange();
  range.selectNodeContents(cell);
  const width = range.getBoundingClientRect().width;
  range.detach?.();
  return width + horizontalChrome(cell);
}

/**
 * Natural width of a header: its inner row laid out at `max-content` for one
 * synchronous measurement, so the label stops truncating and the sort glyph
 * and any move buttons keep their room. Restored before anything paints.
 */
function headerNeeds(cell: HTMLElement): number {
  const inner = cell.querySelector<HTMLElement>(".data-table__head-inner");
  if (!inner) return cellNeeds(cell);
  const previous = inner.style.width;
  inner.style.width = "max-content";
  const width = inner.getBoundingClientRect().width;
  inner.style.width = previous;
  return width + horizontalChrome(cell);
}

/**
 * How wide `columnId` has to be to show its header and every row currently
 * rendered without truncating — the current page, or the virtualizer's window.
 * Rows that are not in the DOM cannot be measured, and measuring all of a
 * 100,000-row table to size one column is not a trade worth making.
 *
 * `null` when nothing of the column is rendered (it is hidden). The caller
 * clamps the result to the column's bounds (`settingsFitWidth`).
 */
export function measureColumnFit(root: Element, columnId: string): number | null {
  let widest: number | null = null;
  for (const cell of root.querySelectorAll<HTMLElement>("th[data-column-id], td[data-column-id]")) {
    if (cell.dataset.columnId !== columnId) continue;
    const needs = cell.tagName === "TH" ? headerNeeds(cell) : cellNeeds(cell);
    widest = widest === null ? needs : Math.max(widest, needs);
  }
  return widest;
}
