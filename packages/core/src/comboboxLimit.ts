/**
 * How many matches a Combobox draws at once unless told otherwise.
 *
 * Every drawn option is a part the machine walks and the framework renders,
 * and the work grows faster than the list: at 5,000 options opening took 6–7s
 * in Svelte and 2s in Vue (#283). A hundred is more than anyone scrolls
 * through, and typing narrows the rest.
 */
export const COMBOBOX_LIMIT = 100;

/** The row after a capped list, saying that typing finds the rest. */
export const COMBOBOX_MORE_MESSAGE = "Keep typing to see more results.";

/** The options a Combobox draws, and whether some matches are left out. */
export interface LimitedMatches<T> {
  items: T[];
  /** Some matches are not drawn, so the list shows the "keep typing" row. */
  more: boolean;
}

/**
 * The first `limit` matches, in order, plus any chosen option among the rest.
 *
 * The chosen ones stay because zag works out the box's text from the drawn
 * collection: a value preselected past the cap would otherwise open on an
 * empty box. They follow the capped ones, in list order, so the first
 * `limit` rows are the same whatever is chosen.
 *
 * `Infinity` draws every match. Any other limit is rounded down and is never
 * less than one.
 */
export function limitMatches<T extends { value: string }>(
  matches: readonly T[],
  limit: number = COMBOBOX_LIMIT,
  chosen: readonly string[] = [],
): LimitedMatches<T> {
  const cap = Number.isNaN(limit) ? COMBOBOX_LIMIT : Math.max(1, Math.floor(limit));
  if (matches.length <= cap) return { items: [...matches], more: false };
  const items = matches.slice(0, cap);
  if (chosen.length) {
    const kept = new Set(chosen);
    for (let i = cap; i < matches.length; i++) {
      const match = matches[i]!;
      if (kept.has(match.value)) items.push(match);
    }
  }
  return { items, more: items.length < matches.length };
}
