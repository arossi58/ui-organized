// `@ui-organized/core/content-name`: the name a control's content gives it.
//
// A close control whose content the caller supplies needs an `aria-label` only
// when that content names nothing: an icon alone. With text in it, a label would
// replace the words the control shows, which WCAG 2.5.3 (Label in Name) forbids.
// Which case applies can only be read from the rendered element, since the
// content may be a snippet, a slot or a projected component, so each library
// watches it on mount and hands the result to `closeTriggerLabel` in "./index".
//
// Like "./chat", it is typed structurally, since core compiles without the DOM
// lib, and it lives outside "./index", which stays free of the DOM.

/** A node of the control's content. A DOM `Node` satisfies it. */
export interface ContentNode {
  readonly nodeType: number;
  readonly nodeValue: string | null;
  readonly childNodes: ArrayLike<ContentNode>;
  getAttribute?(name: string): string | null;
}

export interface ContentObserver {
  observe(target: ContentNode, options: object): void;
  disconnect(): void;
}
export type ContentObserverConstructor = new (callback: () => void) => ContentObserver;

const TEXT_NODE = 3;
const ELEMENT_NODE = 1;

/**
 * The text an element's content contributes to its accessible name.
 *
 * Its text, minus whatever sits under `aria-hidden="true"` (a decorative "×"
 * names nothing), plus a descendant's own `aria-label` in place of that
 * descendant's content (a labelled icon names its button). A small part of the
 * accessible-name algorithm, enough to tell "has words" from "icon alone".
 */
export function nameFromContent(node: ContentNode): string {
  let name = "";
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === TEXT_NODE) {
      name += child.nodeValue ?? "";
    } else if (child.nodeType === ELEMENT_NODE) {
      if (child.getAttribute?.("aria-hidden") === "true") continue;
      const label = child.getAttribute?.("aria-label")?.trim();
      name += label ? ` ${label} ` : nameFromContent(child);
    }
  }
  return name;
}

export interface WatchContentNameOptions {
  /** For tests. Defaults to the global `MutationObserver`; without one, it reads once. */
  MutationObserver?: ContentObserverConstructor;
}

/**
 * Report `nameFromContent(element)` now and whenever the content changes.
 * Returns the cleanup. Call it on mount: it reads the rendered element.
 */
export function watchContentName(
  element: ContentNode,
  onChange: (name: string) => void,
  options: WatchContentNameOptions = {},
): () => void {
  const read = () => onChange(nameFromContent(element));
  read();
  const Observer =
    options.MutationObserver ??
    (globalThis as { MutationObserver?: ContentObserverConstructor }).MutationObserver;
  if (!Observer) return () => {};
  const observer = new Observer(read);
  observer.observe(element, {
    childList: true,
    characterData: true,
    subtree: true,
    // Only the two attributes that can change the answer. The control's own
    // `aria-label`, written in response, is one of them, but only its content
    // is read, so the answer comes back the same and nothing re-renders.
    attributes: true,
    attributeFilter: ["aria-hidden", "aria-label"],
  });
  return () => observer.disconnect();
}
