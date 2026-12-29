// `@ui-organized/core/context-menu`: where a context menu opens when no
// pointer placed it.
//
// A context menu hangs from the point a right-click or a long press landed on.
// Opened by the page instead, through `open` or `defaultOpen`, it has no such
// point, and none of the four libraries gave it one (#363): zag left the menu
// at its initial `translate(0, -100vh)`, above the window, and Angular's CDK
// pushed it into the page's top-left corner. Such a menu opens from the start
// corner of its trigger area, as if the area had been right-clicked there: the
// top-left corner in a left-to-right page, the top-right one under
// `dir="rtl"`. Each library hands this point to its positioning as a zero-size
// anchor, the same shape a right-click's point takes.
//
// The direction is the area's computed `direction`, which follows the nearest
// `dir` attribute, as the stylesheets' `--direction-sign` does (#287). In the
// three Ark libraries the nearest one is the `dir` zag writes on the trigger
// area itself, which is also the direction zag aligns the menu by.
//
// DOM-touching, so it lives behind its own "./context-menu" entry and never
// reaches the recipes in "./index". Core compiles without the DOM lib, so the
// shapes are structural; an `HTMLElement` satisfies them.

/** A point in viewport coordinates, as a right-click's `clientX` and `clientY`. */
export interface ContextMenuPoint {
  x: number;
  y: number;
}

/** The trigger area: the element a right-click on which opens the menu. */
export interface ContextMenuArea {
  getBoundingClientRect(): { readonly left: number; readonly right: number; readonly top: number };
  readonly ownerDocument?: {
    readonly defaultView: {
      getComputedStyle(element: ContextMenuArea): { readonly direction: string };
    } | null;
  } | null;
}

/**
 * Where a context menu opened without a pointer hangs from: the start corner
 * of its trigger area. Read when the menu is placed, not when it mounts, so it
 * follows an area that has moved since.
 */
export function contextMenuOrigin(area: ContextMenuArea): ContextMenuPoint {
  const box = area.getBoundingClientRect();
  const rtl = area.ownerDocument?.defaultView?.getComputedStyle(area).direction === "rtl";
  return { x: rtl ? box.right : box.left, y: box.top };
}
