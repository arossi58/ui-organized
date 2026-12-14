/**
 * The category filter Integrations, Portfolio, Careers and CollectionHeader
 * share: which category is chosen, the tab or option that stands for it, the
 * words for how many entries a change left, and the text a search compares.
 * One module, so a filter chooses the same entries in every block and in all
 * four frameworks.
 */

import { blockCountLabel } from "./shared.js";

/** The value of a filter's first tab or option, which shows every category. */
export const FILTER_ALL = "all";

/** What a filter lists: categories, departments, anything with an id. */
export interface FilterEntry {
  id: string;
}

/**
 * The id the filter shows as chosen: `id` when the filter lists it, or `null`,
 * everything, when it doesn't. The list and the filter then agree, rather than
 * an unknown id emptying the list under "all".
 */
export function resolveFilterId(
  entries: readonly FilterEntry[],
  id: string | null | undefined,
): string | null {
  if (id == null) return null;
  return entries.some((entry) => entry.id === id) ? id : null;
}

/**
 * The tab (or option) that stands for `id`: `FILTER_ALL` for `null` or an id
 * the filter doesn't list, else the entry's position as a string ("0", "1",
 * …). Positions, because an id may hold anything, and Tabs and Select build
 * element ids out of their values.
 */
export function filterTabValue(
  entries: readonly FilterEntry[],
  id: string | null | undefined,
): string {
  const index = id == null ? -1 : entries.findIndex((entry) => entry.id === id);
  return index === -1 ? FILTER_ALL : String(index);
}

/**
 * The id a tab value stands for, the reverse of `filterTabValue`: `null` for
 * `FILTER_ALL` or a value that is no entry's position, else that entry's id.
 * Tabs hands back a number when it was given one.
 */
export function filterTabId(
  entries: readonly FilterEntry[],
  value: string | number,
): string | null {
  const text = String(value);
  if (!/^\d+$/.test(text)) return null;
  return entries[Number(text)]?.id ?? null;
}

/** The words for `count` of something: every `{count}` in `template` replaced. */
export function filterCountLabel(template: string, count: number): string {
  return blockCountLabel(template, count);
}

/**
 * Text as a search compares it: lower case, accents dropped ("é" matches "e"),
 * and every run of white space one space.
 */
export function normalizeFilterText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}
