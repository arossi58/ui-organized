/**
 * The cases Integrations is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings, and links as blocks-core's `BlockLinkData` with an
 * `href`. A router link is not in these cases: every framework overrides a link
 * its own way, so the ports' unit tests cover it. A block has one tone case at
 * most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Integrations has two:
 *    `actions` (beside the heading) and `noResults` (shown when the filter and
 *    the search leave nothing).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - A per-item rich field goes in the item as a string and renders with the
 *    name `item-<field>`. Integrations has one: an item's `logo`, as
 *    `<div class="parity-slot" data-slot="item-logo">Ottermill mark</div>`.
 *    An item without one gets a FeaturedIcon of its `icon` instead.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The filter is a SegmentedControl whose values are "all" and each category's
 * position ("0", "1", …), named by `filterLabel` (default "Category"). The
 * search is a SearchInput named by `search.label` (default "Search") through
 * `aria-label`. Filtering is blocks-core's `integrationMatches`. The live
 * region (`p.block-integrations__status[role=status]`) renders whenever a
 * control does, empty until the first change after mount.
 */
import type {
  BlockAlign,
  BlockIntegrationCategoryData,
  BlockIntegrationItemData,
  BlockIntegrationsColumns,
  BlockIntegrationsVariant,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** An integration with its rich field: `logo` renders as the `item-logo` slot. */
export type ParityIntegrationItem = BlockIntegrationItemData & { logo?: string };

/** Slots: `actions`, `noResults`. Item slot: `item-logo`. */
export type IntegrationsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: ParityIntegrationItem[];
  variant?: BlockIntegrationsVariant;
  columns?: BlockIntegrationsColumns;
  align?: BlockAlign;
  filter?: { categories: BlockIntegrationCategoryData[]; allLabel: string };
  filterLabel?: string;
  category?: string | null;
  defaultCategory?: string | null;
  search?: { placeholder?: string; label?: string };
  query?: string;
  defaultQuery?: string;
  resultsLabel?: string;
  tone?: BlockTone;
  slots?: ParitySlots;
};

// Icons are `check` and `info`: the names every stub icon set registers.
export const INTEGRATIONS: ParityIntegrationItem[] = [
  {
    id: "email",
    name: "Email",
    description: "A summary on the schedule you choose.",
    categories: ["messages"],
    icon: "check",
    action: { label: "Set up email", href: "#email" },
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Due dates beside your meetings.",
    categories: ["messages"],
    icon: "info",
  },
  {
    id: "exports",
    name: "Exports",
    description: "A file every morning.",
    categories: ["files", "data"],
    icon: "check",
    action: { label: "Plan an export", href: "#exports" },
  },
  {
    id: "webhooks",
    name: "Webhooks",
    description: "Tell your service when something changes.",
    categories: ["data"],
    icon: "info",
    action: { label: "Read the guide", href: "#webhooks" },
  },
];

export const FILTER = {
  allLabel: "All",
  categories: [
    { id: "messages", label: "Messages" },
    { id: "files", label: "Files" },
    { id: "data", label: "Data" },
  ],
};

const LOGOS: ParityIntegrationItem[] = [
  { name: "Ottermill", logo: "Ottermill mark", action: { label: "Ottermill", href: "#o" } },
  { name: "Quillworks", logo: "Quillworks mark" },
];

const HEADING = {
  eyebrow: "Integrations",
  title: "Works with the tools you have",
  description: "Connect them in a minute.",
};

const NO_RESULTS = { noResults: "No integrations match" };

export const INTEGRATIONS_CASES: BlockCase<IntegrationsCaseProps>[] = [
  { name: "default", props: { ...HEADING, items: INTEGRATIONS } },
  { name: "variant/cards", props: { ...HEADING, variant: "cards", items: INTEGRATIONS } },
  { name: "columns/3", props: { title: "Integrations", columns: 3, items: INTEGRATIONS } },
  {
    name: "variant/cards, columns/2",
    props: { title: "Integrations", variant: "cards", columns: 2, items: INTEGRATIONS },
  },
  { name: "item logos", props: { title: "Integrations", items: LOGOS } },
  {
    name: "filter",
    props: { ...HEADING, items: INTEGRATIONS, filter: FILTER, slots: NO_RESULTS },
  },
  {
    name: "filter, defaultCategory",
    props: {
      title: "Integrations",
      items: INTEGRATIONS,
      filter: FILTER,
      defaultCategory: "data",
      slots: NO_RESULTS,
    },
  },
  {
    name: "search",
    props: {
      title: "Integrations",
      items: INTEGRATIONS,
      search: { placeholder: "Search integrations" },
      slots: NO_RESULTS,
    },
  },
  // Matches a category's label: Exports and Webhooks are in Data.
  {
    name: "search, defaultQuery",
    props: {
      title: "Integrations",
      items: INTEGRATIONS,
      search: {},
      defaultQuery: "data",
      slots: NO_RESULTS,
    },
  },
  {
    name: "no results",
    props: {
      title: "Integrations",
      items: INTEGRATIONS,
      search: {},
      defaultQuery: "spreadsheet",
      slots: NO_RESULTS,
    },
  },
  {
    name: "filter and search, custom labels",
    props: {
      title: "Integrations",
      variant: "cards",
      items: INTEGRATIONS,
      filter: FILTER,
      filterLabel: "Kind",
      search: { label: "Find", placeholder: "Find one" },
      resultsLabel: "{count} shown",
      slots: { ...NO_RESULTS, actions: "Request one" },
    },
  },
  {
    name: "align/center",
    props: {
      ...HEADING,
      align: "center",
      items: INTEGRATIONS,
      filter: FILTER,
      search: {},
      slots: NO_RESULTS,
    },
  },
  // No title: no SectionHeader, and the cards' names are h2.
  { name: "no title", props: { variant: "cards", items: INTEGRATIONS } },
  {
    name: "headingLevel/3",
    props: { ...HEADING, headingLevel: 3, variant: "cards", items: INTEGRATIONS },
  },
  {
    name: "tone/inverse",
    props: { tone: "inverse", variant: "cards", title: "Connect your stack", items: INTEGRATIONS },
  },
];
