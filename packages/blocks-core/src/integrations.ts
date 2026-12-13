/**
 * Integrations: its class recipe, its default columns, and the filtering every
 * adapter shares, so a category and a query find the same integrations in all
 * four frameworks.
 */
import { cva, type VariantProps } from "class-variance-authority";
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
 * The category the filter shows as chosen: `category` when the filter lists
 * it, or `null`, every category, when it doesn't. The list and the filter
 * then agree, rather than an unknown id emptying the list under "all".
 */
export function resolveIntegrationsCategory(
  categories: readonly BlockIntegrationCategoryData[],
  category: string | null | undefined,
): string | null {
  if (category == null) return null;
  return categories.some((entry) => entry.id === category) ? category : null;
}

/** The text an integration is searched by. Anything that isn't a string is skipped. */
export interface IntegrationSearchFields {
  name?: unknown;
  description?: unknown;
  categories?: readonly string[];
}

/**
 * Text as a search compares it: lower case, accents dropped ("é" matches "e"),
 * and every run of white space one space.
 */
export function normalizeIntegrationText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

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
  const terms = normalizeIntegrationText(query ?? "")
    .split(" ")
    .filter(Boolean);
  if (terms.length === 0) return true;
  const labels = (item.categories ?? []).map(
    (id) => categories.find((entry) => entry.id === id)?.label,
  );
  const haystack = normalizeIntegrationText(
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

/** The live region's words for `count` results: every `{count}` in `template` replaced. */
export function integrationsResultsLabel(template: string, count: number): string {
  return template.split("{count}").join(String(count));
}
