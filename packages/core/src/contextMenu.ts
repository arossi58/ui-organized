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

/** Finds an element by id: a document, or a shadow root. */
interface ContextMenuScope<Area> {
  getElementById(id: string): Area | null;
}

/** The window's frame scheduling, which waits for a positioner to arrive. */
interface ContextMenuFrames {
  requestAnimationFrame(callback: () => void): number;
  cancelAnimationFrame(handle: number): void;
}

/** The menu's positioner, which the trigger area is found from. */
export interface ContextMenuPositioner<Area> {
  readonly isConnected: boolean;
  getRootNode(): object;
  readonly ownerDocument:
    | (ContextMenuScope<Area> & { readonly defaultView: ContextMenuFrames | null })
    | null;
}

/**
 * Call `place` with the menu's trigger area, found by its `id` from where the
 * positioner is: the shadow root it is in, or its document. Returns a function
 * that cancels a call still waiting.
 *
 * Only once the positioner is in the document. Until then `getRootNode()` is
 * the detached tree's own top element, which has no `getElementById`: in a
 * Next.js page with a menu open from the start, React ran its placement on the
 * server-rendered positioner, which hydration had just replaced with the one
 * Ark portals, and the TypeError took the whole page down with it (#374). A
 * positioner that is out of the document is waited for, a frame at a time, so
 * the menu is still placed once it arrives. A root that cannot find by id
 * falls back to the positioner's document.
 */
export function withContextMenuArea<Area>(
  positioner: ContextMenuPositioner<Area>,
  id: string | null | undefined,
  place: (area: Area) => void,
): () => void {
  const doc = positioner.ownerDocument;
  const view = doc?.defaultView ?? null;
  let frame: number | null = null;
  const attempt = (): void => {
    frame = null;
    if (!positioner.isConnected) {
      if (view) frame = view.requestAnimationFrame(attempt);
      return;
    }
    const root = positioner.getRootNode() as Partial<ContextMenuScope<Area>>;
    const scope =
      typeof root.getElementById === "function" ? (root as ContextMenuScope<Area>) : doc;
    const area = id ? scope?.getElementById(id) : null;
    if (area) place(area);
  };
  attempt();
  return () => {
    if (frame !== null) view?.cancelAnimationFrame(frame);
    frame = null;
  };
}
