/**
 * Where focus goes when the element that has it can't keep it: a button that
 * disables itself under the reader, or a part of a block that goes away.
 *
 * A focused element that is disabled, or leaves the document, drops focus on
 * the page (`<body>`), and the next Tab starts again from the top. A block
 * says where focus belongs instead (a neighbour, or the nearest thing left),
 * and these move it there the same way in all four frameworks. They only ever
 * move focus that would otherwise be lost: from nowhere, or from the element
 * being disabled or removed, never from somewhere the reader has gone since.
 *
 * blocks-core compiles without the DOM library, so, as in `timeline.ts`, the
 * little these touch is described structurally. Every `HTMLElement` is one.
 */

/** What these read of an element. An `HTMLElement` is one. */
export interface BlockFocusElement {
  focus(options?: { preventScroll?: boolean }): void;
  matches(selector: string): boolean;
  closest(selector: string): unknown;
  contains(other: unknown): boolean;
  compareDocumentPosition(other: unknown): number;
  querySelectorAll(selector: string): ArrayLike<unknown>;
  readonly tabIndex: number;
  readonly isConnected: boolean;
  readonly ownerDocument: BlockFocusDocument;
  checkVisibility?(options?: { visibilityProperty?: boolean }): boolean;
}

/** What these read of a document. A `Document` is one. */
export interface BlockFocusDocument {
  readonly activeElement: unknown;
  readonly body: unknown;
  querySelectorAll(selector: string): ArrayLike<unknown>;
}

/** A `focusin` or `focusout` event, as far as `blockFocusFallback` reads it. A `FocusEvent` is one. */
export interface BlockFocusEvent {
  readonly target: unknown;
  readonly relatedTarget?: unknown;
}

/**
 * What `blockFocusFallback` listens on and watches: a block's root. An
 * `HTMLElement` is one.
 */
export interface BlockFocusRoot {
  addEventListener(type: "focusin" | "focusout", listener: (event: BlockFocusEvent) => void): void;
  removeEventListener(
    type: "focusin" | "focusout",
    listener: (event: BlockFocusEvent) => void,
  ): void;
}

/** A `MutationObserver`, as far as `blockFocusFallback` uses one. */
type Observer = {
  observe(
    target: unknown,
    options: { attributes: true; attributeFilter: string[]; subtree: true },
  ): void;
  disconnect(): void;
};
type ObserverConstructor = new (callback: () => void) => Observer;

/** `Node.DOCUMENT_POSITION_FOLLOWING`: the other node comes after this one. */
const FOLLOWING = 4;

/**
 * What the keyboard can reach with Tab: the elements that take focus of
 * themselves, and any other with a `tabindex`. `blockCanFocus` then drops the
 * disabled, the hidden and the inert, and those `tabindex="-1"` takes out of
 * the order.
 */
export const BLOCK_TABBABLE = [
  "a[href]",
  "area[href]",
  "button",
  'input:not([type="hidden"])',
  "select",
  "textarea",
  "iframe",
  "summary",
  '[contenteditable]:not([contenteditable="false"])',
  "[tabindex]",
].join(", ");

/**
 * Whether Tab can reach `element`: in the document, one of `BLOCK_TABBABLE`,
 * not disabled, not out of the order, and drawn. A browser says whether it is
 * drawn; jsdom, which draws nothing, can't, so there every element counts as
 * drawn unless it is inside `hidden`.
 */
export function blockCanFocus(element: BlockFocusElement): boolean {
  if (!element.isConnected || !element.matches(BLOCK_TABBABLE)) return false;
  if (element.tabIndex < 0 || element.matches(":disabled")) return false;
  if (element.closest("[hidden], [inert]") != null) return false;
  return element.checkVisibility?.({ visibilityProperty: true }) ?? true;
}

/** The first element inside `root`, in document order, that Tab can reach; `null` when none. */
export function blockFirstFocusable(
  root: BlockFocusElement | null | undefined,
): BlockFocusElement | null {
  if (root == null) return null;
  const all = Array.from(root.querySelectorAll(BLOCK_TABBABLE)) as BlockFocusElement[];
  return all.find(blockCanFocus) ?? null;
}

/**
 * The nearest element Tab can reach outside `element`: the first after it in
 * the document, else the last before it, else `null`.
 *
 * For what a part of a block hands focus to as it goes away (a dismissed
 * Banner): decided while the part is still in the document, since what comes
 * after an element that has gone can't be told.
 */
export function blockFocusableBeside(element: BlockFocusElement): BlockFocusElement | null {
  const all = Array.from(
    element.ownerDocument.querySelectorAll(BLOCK_TABBABLE),
  ) as BlockFocusElement[];
  let before: BlockFocusElement | null = null;
  for (const candidate of all) {
    if (element.contains(candidate) || !blockCanFocus(candidate)) continue;
    // In document order, so the first that follows is the nearest after, and
    // the last seen before it the nearest before.
    if (element.compareDocumentPosition(candidate) & FOLLOWING) return candidate;
    before = candidate;
  }
  return before;
}

/**
 * Whether focus is lost, or about to be: on nothing, on the page itself, or on
 * or inside one of `from`, the elements being disabled or taken away. Anywhere
 * else is somewhere the reader went, and stays theirs.
 */
export function blockFocusLost(
  doc: BlockFocusDocument,
  from: readonly (BlockFocusElement | null | undefined)[] = [],
): boolean {
  const active = doc.activeElement;
  if (active == null || active === doc.body) return true;
  return from.some((element) => element != null && element.contains(active));
}

/**
 * Focus `target` if focus would otherwise be lost (`blockFocusLost` with
 * `from`), and say whether it moved. Nothing for a target that is missing,
 * out of the document, or disabled.
 */
export function blockRestoreFocus(
  target: BlockFocusElement | null | undefined,
  from: readonly (BlockFocusElement | null | undefined)[] = [],
): boolean {
  if (target == null || !target.isConnected || target.matches(":disabled")) return false;
  const doc = target.ownerDocument;
  if (doc.activeElement === target || !blockFocusLost(doc, from)) return false;
  target.focus();
  return true;
}

/**
 * Before `element` goes away (a Banner dismissed): if focus is in it, or
 * nowhere, move it to the nearest element Tab can reach beside it
 * (`blockFocusableBeside`), while what is beside it can still be told. Says
 * whether it moved.
 */
export function blockFocusBeside(element: BlockFocusElement): boolean {
  if (!blockFocusLost(element.ownerDocument, [element])) return false;
  return blockRestoreFocus(blockFocusableBeside(element), [element]);
}

/** The element that has focus, when it is `root` or inside it; else `null`. */
export function blockFocusedIn(
  root: BlockFocusElement | null | undefined,
): BlockFocusElement | null {
  const active = root?.ownerDocument.activeElement;
  return root != null && active != null && root.contains(active)
    ? (active as BlockFocusElement)
    : null;
}

type Timers = {
  requestAnimationFrame?: (callback: () => void) => number;
  cancelAnimationFrame?: (handle: number) => void;
  setTimeout: (callback: () => void, ms?: number) => unknown;
  clearTimeout: (handle: never) => void;
};

/**
 * Focus what `target` names once a dialog that just closed has let go of
 * focus, if focus is lost by then (`blockRestoreFocus` with `from`). Returns
 * a cleanup that cancels a move still waiting.
 *
 * A dialog puts focus back on what had it as it opened, a task after it
 * closes (zag's trap) or a frame after (the CDK's), so this waits a frame and
 * then a task, as `returnGalleryFocus` does. `target` is read only then, so it
 * can say where to go if what opened the dialog has gone meanwhile (the
 * button of a row the page has just deleted).
 */
export function returnBlockFocus(
  target: () => BlockFocusElement | null | undefined,
  from: readonly (BlockFocusElement | null | undefined)[] = [],
): () => void {
  const timers = globalThis as unknown as Timers;
  let frame: number | undefined;
  let task: unknown;
  const move = () => {
    task = undefined;
    blockRestoreFocus(target(), from);
  };
  const later = () => {
    frame = undefined;
    task = timers.setTimeout(move, 0);
  };
  if (timers.requestAnimationFrame) frame = timers.requestAnimationFrame(later);
  else later();
  return () => {
    if (frame !== undefined) timers.cancelAnimationFrame?.(frame);
    if (task !== undefined) timers.clearTimeout(task as never);
  };
}

/**
 * Hand focus on whenever a control inside `root` is disabled while it has it,
 * and return the cleanup that stops listening.
 *
 * A focused button that disables itself (Post once its draft is sent, a
 * carousel's Next on its last slide, Reset with nothing left to put back)
 * would leave focus on a control nothing can use, or on the page. A task
 * after it is disabled this focuses what `next` names for the control it was
 * taken from. Nothing when `next` names nothing, or when focus has gone
 * somewhere by then other than the page or the disabled control itself.
 *
 * Two things say a focused control was disabled, because no one browser
 * behaviour can be relied on for it:
 *
 *  - **The blur.** Chromium and Firefox keep focus on the control until they
 *    next draw, then blur it (the focus fixup rule) and focus is on the page.
 *    That blur goes to no element (`relatedTarget` is null) from a control
 *    that is now disabled, and is heard on `focusout`.
 *  - **The attribute.** A browser that never blurs the control, or blurs it
 *    without an event, still has to write its `disabled`, which every
 *    framework's property write reflects to the attribute. The control that
 *    last took focus inside `root` (`focusin`, and no `focusout` since) is
 *    remembered, and a `MutationObserver` on `root`'s `disabled` attributes
 *    sees it disabled, by its own attribute or a fieldset's.
 *
 * Either one starts the move, and a control has at most one move waiting, so
 * the browsers that give both move focus once. The attribute is seen before
 * the browser blurs the control, so a control enabled again by the time the
 * move runs, and still focused, keeps focus. Any other blur is left alone:
 * focus moving on to another element, the window losing focus, a control
 * removed (which no blur reliably reports, so a block that removes one moves
 * focus itself).
 *
 * The control stays natively disabled: `next` is read when the move runs, so
 * it sees the block as it is drawn then.
 */
export function blockFocusFallback(
  root: BlockFocusRoot,
  next: (lost: BlockFocusElement) => BlockFocusElement | null | undefined,
): () => void {
  const timers = globalThis as unknown as Timers;
  const waiting = new Map<BlockFocusElement, unknown>();
  const isElement = (target: unknown): target is BlockFocusElement =>
    target != null && typeof (target as BlockFocusElement).matches === "function";
  /** The control inside `root` that has focus, from its `focusin` to its `focusout`. */
  let focused: BlockFocusElement | null = null;

  const handOn = (lost: BlockFocusElement) => {
    if (waiting.has(lost)) return;
    const handle = timers.setTimeout(() => {
      waiting.delete(lost);
      // Enabled again and still focused (a button busy for a moment): it keeps focus.
      if (lost.ownerDocument.activeElement === lost && !lost.matches(":disabled")) return;
      blockRestoreFocus(next(lost), [lost]);
    }, 0);
    waiting.set(lost, handle);
  };
  const onFocusIn = (event: BlockFocusEvent) => {
    focused = isElement(event.target) ? event.target : null;
  };
  const onFocusOut = (event: BlockFocusEvent) => {
    const lost = event.target;
    if (!isElement(lost)) return;
    if (focused === lost) focused = null;
    if (event.relatedTarget == null && lost.matches(":disabled")) handOn(lost);
  };
  const onDisabled = () => {
    if (focused != null && focused.matches(":disabled")) handOn(focused);
  };

  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);
  // Absent on a server, where nothing has focus to lose.
  const Observer = (globalThis as { MutationObserver?: ObserverConstructor }).MutationObserver;
  const observer = Observer ? new Observer(onDisabled) : null;
  observer?.observe(root, { attributes: true, attributeFilter: ["disabled"], subtree: true });

  return () => {
    observer?.disconnect();
    root.removeEventListener("focusin", onFocusIn);
    root.removeEventListener("focusout", onFocusOut);
    for (const handle of waiting.values()) timers.clearTimeout(handle as never);
    waiting.clear();
    focused = null;
  };
}
