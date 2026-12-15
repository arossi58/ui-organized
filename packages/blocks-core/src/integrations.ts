/**
 * Integrations: its class recipe, its default columns, and the filtering every
 * adapter shares, so a category and a query find the same integrations in all
 * four frameworks.
 */
import { cva, type VariantProps } from "class-variance-authority";
import { normalizeFilterText } from "./filter.js";
import type {
  BlockIntegrationCategoryData,
  BlockIntegrationsColumns,
  BlockIntegrationsVariant,
} from "./showcase.js";

/**
 * An Integrations block's root, on top of the section classes: tiles of logo
 * and name, or a card each, and whether the heading and the controls centre.
 */
export const blockIntegrationsStyles = cva("block-integrations", {
  variants: {
    variant: {
      grid: "block-integrations--grid",
      cards: "block-integrations--cards",
    } satisfies Record<BlockIntegrationsVariant, string>,
    align: {
      start: "block-integrations--align-start",
      center: "block-integrations--align-center",
    },
  },
  defaultVariants: { variant: "grid", align: "start" },
});

export type BlockIntegrationsVariants = VariantProps<typeof blockIntegrationsStyles>;

/**
 * The columns at the widest: `columns` when given, else four tiles across, or
 * three cards, which hold a sentence each and need the room.
 */
export function integrationsColumns(
  variant: BlockIntegrationsVariant | undefined,
  columns?: BlockIntegrationsColumns,
): BlockIntegrationsColumns {
  return columns ?? (variant === "cards" ? 3 : 4);
}

/** What a reader has narrowed the list to. `null` or unset is no narrowing. */
export interface IntegrationsFilterState {
  /** A category's id, or `null` for every category. */
  category?: string | null;
  /** The search box's text. */
  query?: string | null;
}

/**
 * The category the filter shows as chosen. `resolveFilterId` under the name
 * the four Integrations ports import.
 */
export { resolveFilterId as resolveIntegrationsCategory } from "./filter.js";

/** The text an integration is searched by. Anything that isn't a string is skipped. */
export interface IntegrationSearchFields {
  name?: unknown;
  description?: unknown;
  categories?: readonly string[];
}

/** `normalizeFilterText`, under Integrations' name. */
export { normalizeFilterText as normalizeIntegrationText } from "./filter.js";

/**
 * Whether one integration is in the narrowed list: in `category` (when one is
 * chosen), and holding every word of `query` somewhere in its name, its
 * description or the labels of its categories, ignoring case and accents.
 * `categories` is the filter's list, which is where the labels come from.
 */
export function integrationMatches(
  item: IntegrationSearchFields,
  { category, query }: IntegrationsFilterState,
  categories: readonly BlockIntegrationCategoryData[] = [],
): boolean {
  if (category != null && !(item.categories ?? []).includes(category)) return false;
  const terms = normalizeFilterText(query ?? "")
    .split(" ")
    .filter(Boolean);
  if (terms.length === 0) return true;
  const labels = (item.categories ?? []).map(
    (id) => categories.find((entry) => entry.id === id)?.label,
  );
  const haystack = normalizeFilterText(
    [item.name, item.description, ...labels]
      .filter((text): text is string => typeof text === "string")
      .join(" "),
  );
  return terms.every((term) => haystack.includes(term));
}

/**
 * The integrations `state` leaves, in their own order. The items come back as
 * they went in, so an adapter can filter its own richer items by their text.
 */
export function filterIntegrations<T extends IntegrationSearchFields>(
  items: readonly T[],
  state: IntegrationsFilterState,
  categories: readonly BlockIntegrationCategoryData[] = [],
): T[] {
  return items.filter((item) => integrationMatches(item, state, categories));
}

/**
 * The live region's words for `count` results. `filterCountLabel` under the
 * name the four Integrations ports import.
 */
export { filterCountLabel as integrationsResultsLabel } from "./filter.js";
