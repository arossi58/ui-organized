/**
 * The logic several blocks share that belongs to none of them: the heading
 * level one under a title, and a label with a count in it. One module, so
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

/** A label with a count in it: every `{count}` in `template` replaced. */
export function blockCountLabel(template: string, count: number): string {
  return template.split("{count}").join(String(count));
}
