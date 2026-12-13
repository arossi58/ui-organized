/**
 * The cases CollectionHeader is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package. `propsOf` comes from
 * `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `eyebrow`, `title` and `description` are text
 * props in the ports. A block has one tone case at most, to show it hands the
 * prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. CollectionHeader has two:
 *    `actions` (beside the heading) and `featured` (one highlighted entry,
 *    under the heading and above the controls).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: the block's "is there a featured entry?" has to get the same
 *    answer in every framework.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The filter is the library Tabs (underline, the default size) inside
 * `div.block-collection-header__filter[role=group]`, named by `filterLabel`
 * (default "Category") through `aria-label`. Its tabs' values are "all" and
 * each category's position ("0", "1", …): blocks-core's
 * `collectionCategoryTab` and `collectionTabCategory`. Every tab's panel is
 * empty, and the stylesheet hides the panels. The search is a SearchInput
 * named by `search.label` (default "Search") through `aria-label`. There is no
 * live region: the block owns no list.
 */
import type {
  BlockCategoryData,
  BlockCollectionHeaderAlign,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `featured`. */
export type CollectionHeaderCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  align?: BlockCollectionHeaderAlign;
  categories?: BlockCategoryData[];
  allLabel?: string;
  category?: string | null;
  defaultCategory?: string | null;
  filterLabel?: string;
  search?: { placeholder?: string; label?: string };
  query?: string;
  defaultQuery?: string;
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
};

export const COLLECTION_CATEGORIES: BlockCategoryData[] = [
  { id: "releases", label: "Releases" },
  { id: "guides", label: "Guides" },
  { id: "field notes", label: "Field notes" },
];

const HEADING = {
  eyebrow: "Blog",
  title: "Notes from the team",
  description: "What we shipped and what we learned.",
};

const FILTER = { categories: COLLECTION_CATEGORIES, allLabel: "All posts" };

export const COLLECTION_HEADER_CASES: BlockCase<CollectionHeaderCaseProps>[] = [
  // A heading alone: no controls wrapper at all.
  { name: "default", props: { ...HEADING } },
  { name: "title only", props: { title: "Notes from the team" } },
  { name: "headingLevel/2", props: { title: "Notes from the team", headingLevel: 2 } },
  // No title: no SectionHeader, and the caller names the section.
  { name: "no title", props: { "aria-label": "Blog", search: {} } },
  { name: "filter", props: { ...HEADING, ...FILTER } },
  { name: "filter label", props: { ...HEADING, ...FILTER, filterLabel: "Topic" } },
  { name: "default category", props: { ...HEADING, ...FILTER, defaultCategory: "guides" } },
  // An id with a space in it: tabs go by position, so it is safe in an element id.
  { name: "controlled category", props: { ...HEADING, ...FILTER, category: "field notes" } },
  // An id the filter doesn't list shows "all".
  { name: "unknown category", props: { ...HEADING, ...FILTER, category: "gone" } },
  { name: "search", props: { ...HEADING, search: {} } },
  {
    name: "search, label and placeholder",
    props: { ...HEADING, search: { label: "Search posts", placeholder: "Find a post" } },
  },
  // A value shows SearchInput's clear button.
  { name: "default query", props: { ...HEADING, search: {}, defaultQuery: "tokens" } },
  { name: "controlled query", props: { ...HEADING, search: {}, query: "tokens" } },
  {
    name: "filter and search",
    props: { ...HEADING, ...FILTER, search: { placeholder: "Search posts" } },
  },
  {
    name: "featured",
    props: {
      ...HEADING,
      ...FILTER,
      search: { placeholder: "Search posts" },
      slots: { featured: "Featured post" },
    },
  },
  {
    name: "actions and featured",
    props: { ...HEADING, slots: { actions: "Subscribe", featured: "Featured post" } },
  },
  {
    name: "align/center",
    props: {
      ...HEADING,
      ...FILTER,
      align: "center",
      search: { placeholder: "Search posts" },
      slots: { featured: "Featured post" },
    },
  },
  // `data-tone="inverse"` on the root.
  {
    name: "tone/inverse",
    props: { ...HEADING, ...FILTER, tone: "inverse", search: {} },
  },
];
