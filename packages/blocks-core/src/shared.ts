/**
 * The logic several blocks share that belongs to none of them: the heading
 * level one under a title, a label with values in it, and where focus goes
 * when something leaves a list. One module, so
 * every block that needs either answers the same way in all four frameworks.
 */

/** A heading's level, as the `h1` to `h6` it is drawn as. */
export type BlockHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The heading level of what sits under a block's title: one below
 * `headingLevel` when the block has a title, and `headingLevel` itself when it
 * has none, so the outline skips no level. Never past 6, nor under 1.
 */
export function blockHeadingLevelBelow(headingLevel: number, hasTitle = true): BlockHeadingLevel {
  const level = hasTitle ? headingLevel + 1 : headingLevel;
  return Math.min(Math.max(level, 1), 6) as BlockHeadingLevel;
}

/**
 * A label with its values in: every `{name}` in `template` that `values` has
 * is replaced, in one pass, and any other is left as written. A value that
 * itself holds a `{name}` (a title such as "Plan {next}") is never filled in
 * again.
 */
export function blockLabel(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}

/** A label with a count in it: every `{count}` in `template` replaced. */
export function blockCountLabel(template: string, count: number): string {
  return blockLabel(template, { count });
}

/**
 * An unread count in words, such as "Unread: 3", from a template with
 * `{count}` in it. Empty when there is nothing unread (no count, or none),
 * which is when a block draws no count at all.
 */
export function blockUnreadLabel(template: string, count: number | null | undefined): string {
  return count != null && count > 0 ? blockCountLabel(template, count) : "";
}

/**
 * Where focus goes once the items `goneIds` have left a list the reader sees
 * (removed, cleared, or filtered out): the id of the first item after the
 * first of them that stays, else of the last one before it that stays, else
 * `null` when none stays, where a block sends focus to its empty state or
 * its field. `items` is the list as it was drawn before the change; with
 * nothing of it gone, the first item.
 *
 * Decided when the reader acts, while the neighbours are still known.
 */
export function blockNextFocus(
  items: readonly { id: string }[],
  goneIds: string | readonly string[],
): string | null {
  const gone = new Set(typeof goneIds === "string" ? [goneIds] : goneIds);
  const stays = (item: { id: string }) => !gone.has(item.id);
  const first = items.findIndex((item) => gone.has(item.id));
  if (first === -1) return items.find(stays)?.id ?? null;
  const after = items.slice(first + 1).find(stays);
  if (after != null) return after.id;
  return items.slice(0, first).reverse().find(stays)?.id ?? null;
}
