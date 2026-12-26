/**
 * Type-ahead: typing a letter in a list moves to the next item that starts with
 * it, and typing quickly spells out more of a name.
 *
 * Ported from zag 1.49.2 (MIT), which is what the Ark-based libraries run, so
 * that Angular's lists answer a typed key exactly as theirs do. Zag has two
 * copies of the search, and they differ in small ways that are visible to a
 * user, so both are here behind `match`:
 *
 * - `"collection"` is `ListCollection.search` (`@zag-js/collection`), which
 *   Select and Listbox use. It searches from the item *after* the current one,
 *   skips disabled items, and compares lower-cased prefixes.
 * - `"dom"` is `getByTypeahead` (`@zag-js/dom-query`), which Menu and TreeView
 *   use. It searches from the current item itself, compares with a `search`
 *   collator at base sensitivity (so "e" finds "École"), and trims the text
 *   first. It has no idea of disabled: Menu leaves disabled items out of the
 *   list it searches, and TreeView searches every visible node, disabled ones
 *   included.
 *
 * What they share, and what this file keeps exactly:
 *
 * - Keys accumulate into one search until 350ms pass without a key, measured
 *   from the last key, whether or not anything matched.
 * - The same character typed again ("aaa") searches for that one character,
 *   so repeating a letter cycles through the items that start with it.
 * - A one-character search never lands on the current item: it moves on, and
 *   wraps round the end of the list to reach items before it.
 * - Space is a search character only while a search is in progress (see
 *   `isTypingAhead`); otherwise it is the list's own Space, which chooses.
 */

/** How long a search waits for the next key before it starts again. Zag's default. */
export const TYPEAHEAD_TIMEOUT = 350;

/** One list's search in progress. Keep one per component and pass it to every call. */
export interface TypeaheadState {
  /** Everything typed since the last pause, Space included. */
  keysSoFar: string;
  /** Clears `keysSoFar` once the pause is long enough. */
  timer: ReturnType<typeof setTimeout> | undefined;
}

export function createTypeaheadState(): TypeaheadState {
  return { keysSoFar: "", timer: undefined };
}

/**
 * Whether a search is in progress, which is what decides Space: part of the
 * search while one is, the list's own key while none is.
 */
export function isTypingAhead(state: TypeaheadState): boolean {
  return state.keysSoFar !== "";
}

/** The little of a `KeyboardEvent` a type-ahead check reads. */
export interface TypeaheadKeyEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

/**
 * Whether a key can start or extend a search: one printed character, with
 * neither Ctrl nor Meta held, since those make it a shortcut.
 *
 * Alt counts as typing by default, as it does in zag's own check, because
 * Option on a Mac types a character of its own. Zag's menu refuses it as well,
 * so a menu passes `{ alt: false }`.
 *
 * Space passes, being one character; a list decides what Space means before it
 * asks, with `isTypingAhead`.
 */
export function isTypeaheadKey(
  event: TypeaheadKeyEvent,
  { alt = true }: { alt?: boolean } = {},
): boolean {
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey) return false;
  return alt || !event.altKey;
}

export interface TypeaheadOptions<T> {
  /** The items in reading order. */
  items: readonly T[];
  /** The index of the highlighted or focused item, or -1 when there is none. */
  current: number;
  /** The text an item is found by: its label, or zag's `data-valuetext`. */
  text: (item: T) => string;
  /** Items the search passes over. */
  disabled?: (item: T) => boolean;
  /** Which of zag's two searches to run; see the module comment. */
  match?: "collection" | "dom";
  /** How long to wait for the next key, in ms. */
  timeout?: number;
}

/**
 * Add `key` to the search and return the item it now finds, or `undefined`
 * when nothing matches (the caller then leaves its highlight where it was).
 *
 * The key is kept either way: a search that has stopped matching still swallows
 * Space until the pause, as zag's does.
 */
export function typeahead<T>(
  state: TypeaheadState,
  key: string,
  options: TypeaheadOptions<T>,
): T | undefined {
  const search = state.keysSoFar + key;
  // "aaa" is a search for "a", so a held or repeated letter steps through every
  // item that starts with it instead of finding nothing after the first.
  const query =
    search.length > 1 && Array.from(search).every((char) => char === search.charAt(0))
      ? search.charAt(0)
      : search;
  const found =
    options.match === "dom" ? findInElements(query, options) : findInList(query, options);

  clearTimeout(state.timer);
  state.keysSoFar = search;
  state.timer = setTimeout(() => {
    state.keysSoFar = "";
    state.timer = undefined;
  }, options.timeout ?? TYPEAHEAD_TIMEOUT);
  return found;
}

/** `ListCollection.getByText`: from the item after the current one, round to the current one last. */
function findInList<T>(query: string, options: TypeaheadOptions<T>): T | undefined {
  const { items, current, text, disabled } = options;
  const single = query.length === 1;
  const needle = query.toLowerCase();
  for (let step = 0; step < items.length; step++) {
    const index = (current + step + 1) % items.length;
    const item = items[index] as T;
    if (single && index === current) continue;
    if (disabled?.(item)) continue;
    if (text(item).toLowerCase().startsWith(needle)) return item;
  }
  return undefined;
}

/** `getByText` in dom-query: from the current item itself, round to the one before it. */
function findInElements<T>(query: string, options: TypeaheadOptions<T>): T | undefined {
  const { items, current, text, disabled } = options;
  const single = query.length === 1;
  const needle = query.normalize("NFC");
  const start = Math.max(current, 0);
  for (let step = 0; step < items.length; step++) {
    const index = (start + step) % items.length;
    const item = items[index] as T;
    if (single && index === current) continue;
    if (disabled?.(item)) continue;
    const haystack = text(item).normalize("NFC").trim();
    if (collator().compare(haystack.slice(0, needle.length), needle) === 0) return item;
  }
  return undefined;
}

/**
 * Built on first use rather than at import: this module is bundled into every
 * consumer of core, and a collator built at the top level would be built in
 * every one of them whether or not anything ever typed.
 */
let cached: Intl.Collator | undefined;
function collator(): Intl.Collator {
  cached ??= new Intl.Collator(undefined, { usage: "search", sensitivity: "base" });
  return cached;
}
