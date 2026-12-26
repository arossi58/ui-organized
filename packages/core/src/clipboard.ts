// `@ui-organized/core/clipboard`: copying text, and the copied state a copy
// button shows afterwards.
//
// Clipboard, and the copy button CodeBlock builds on it, used to run on zag's
// clipboard machine in React, Svelte and Vue. That machine enters its copied
// state on every press and starts the write without waiting for it, so a page
// the browser refused clipboard access said "Copied" over an empty clipboard,
// and the rejected write went unhandled. All four libraries now copy through
// these two, which say "Copied" only once the text is there and hand a refusal
// to the page instead.
//
// Like "./focus-modality", it is typed structurally, since core compiles
// without the DOM lib, and it lives outside "./index", which stays free of the
// DOM.

/**
 * The few parts of a DOM `Document` a copy touches.
 *
 * `CopyNode` asks for nothing a DOM `Node` lacks, so a real `Range`, `Selection`
 * and `body`, which take a `Node`, still fit the methods below that take one.
 */
export interface CopyDocument {
  readonly defaultView: CopyWindow | null;
  readonly body: CopyBody | null;
  createElement(tagName: "pre"): CopyElement;
  createRange(): CopyRange;
  execCommand(commandId: string): boolean;
}
export interface CopyWindow {
  readonly navigator: { readonly clipboard?: { writeText?(text: string): Promise<void> } };
  getSelection(): CopySelection | null;
}
export interface CopyBody {
  appendChild(node: CopyNode): unknown;
  removeChild(node: CopyNode): unknown;
}
export interface CopyNode {
  textContent: string | null;
}
export interface CopyElement extends CopyNode {
  readonly style: object;
}
export interface CopyRange {
  selectNodeContents(node: CopyNode): void;
}
export interface CopySelection {
  removeAllRanges(): void;
  addRange(range: CopyRange): void;
}

/** How long the copied state shows, in milliseconds: zag's default, kept. */
export const COPIED_TIMEOUT = 3000;

/**
 * Write `text` to the clipboard. Resolves once it is there, and rejects with
 * the browser's reason when it is not.
 *
 * The async clipboard where the page has one, and otherwise a selected,
 * off-screen node and `execCommand("copy")`: zag's two paths, in its order. Its
 * fallback reported success whatever happened; here the fallback's own answer
 * counts, so `execCommand` returning false (the browser declined) rejects too.
 *
 * Call it from the press itself, before any `await`: both paths need the
 * press's user activation.
 */
export async function copyText(
  text: string,
  doc: CopyDocument | undefined = (globalThis as { document?: CopyDocument }).document,
): Promise<void> {
  if (!doc) throw new Error("There is no document to copy from.");
  const view = doc.defaultView ?? (globalThis as { window?: CopyWindow }).window;
  const clipboard = view?.navigator.clipboard;
  if (clipboard?.writeText !== undefined) return clipboard.writeText(text);

  const { body } = doc;
  const selection = view?.getSelection();
  if (!body || !selection) throw new Error("There is nothing to copy from.");
  const node = doc.createElement("pre");
  Object.assign(node.style, { width: "1px", height: "1px", position: "fixed", top: "5px" });
  node.textContent = text;
  body.appendChild(node);
  try {
    selection.removeAllRanges();
    const range = doc.createRange();
    range.selectNodeContents(node);
    selection.addRange(range);
    const copied = doc.execCommand("copy");
    selection.removeAllRanges();
    if (!copied) throw new Error("The browser refused to copy.");
  } finally {
    body.removeChild(node);
  }
}

/** What a copy reports, read at the press. */
export interface CopyCallbacks {
  /** Milliseconds the copied state shows. Defaults to `COPIED_TIMEOUT`. */
  timeout?: number;
  /** Called with `true` each time a copy succeeds, as zag's machine did. */
  onStatusChange?: (copied: boolean) => void;
  /** Called with the reason when a copy fails. */
  onCopyError?: (error: unknown) => void;
}

export interface CopyStatus {
  /**
   * Copy `text`, and show the copied state only if it worked. A failure shows
   * the copy state, so a press that copied nothing never reads "Copied", and
   * goes to `onCopyError` rather than rejecting.
   */
  copy(text: string, callbacks?: CopyCallbacks, doc?: CopyDocument): Promise<void>;
  /**
   * A copy the browser made itself, from the value box (its `copy` event):
   * shown and reported as a copy, as zag's machine did.
   */
  copied(callbacks?: CopyCallbacks): void;
  /** Stop: the timer is cleared, and a write still in flight changes nothing. */
  destroy(): void;
}

interface Timers {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
}

/**
 * The copied state behind a copy button. `show` renders it: `true` once a copy
 * succeeds, `false` when the timeout ends or a copy fails.
 *
 * A copy while the state shows restarts the timeout rather than stacking a
 * second one, so the later press is not cut short by the earlier one's timer.
 */
export function createCopyStatus(show: (copied: boolean) => void): CopyStatus {
  // Read at each call rather than once, so fake timers in a test reach it.
  const timers = () => globalThis as unknown as Timers;
  let timer: unknown;
  let destroyed = false;

  const settle = (copied: boolean, timeout = COPIED_TIMEOUT) => {
    timers().clearTimeout(timer);
    timer = undefined;
    show(copied);
    if (copied)
      timer = timers().setTimeout(() => {
        timer = undefined;
        show(false);
      }, timeout);
  };
  const succeeded = (callbacks: CopyCallbacks) => {
    settle(true, callbacks.timeout);
    callbacks.onStatusChange?.(true);
  };

  return {
    async copy(text, callbacks = {}, doc) {
      if (destroyed) return;
      try {
        await copyText(text, doc);
      } catch (error) {
        if (destroyed) return;
        settle(false);
        callbacks.onCopyError?.(error);
        return;
      }
      if (!destroyed) succeeded(callbacks);
    },
    copied(callbacks = {}) {
      if (!destroyed) succeeded(callbacks);
    },
    destroy() {
      destroyed = true;
      timers().clearTimeout(timer);
      timer = undefined;
    },
  };
}
