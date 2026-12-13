/**
 * The cases Portfolio is compared in, shared by the SSR spec
 * (`src/cases/Portfolio.tsx`) and the browser scenarios. Playwright loads the
 * scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package.
 *
 * Text is passed as strings, and a project's link as its `href`. A router link
 * (React's `render` and `renderLink`) and an `onClick` are not in these cases:
 * every framework overrides a link its own way, so the ports' unit tests cover
 * it. A block has one tone case at most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Portfolio has two:
 *    `actions` (beside the heading) and `noResults` (in place of the list when
 *    the filter leaves nothing, or there are no projects at all).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - Portfolio has no per-item rich field: a project's title and description
 *    are text, and its image is a URL.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Each project is the entry card BlogPosts draws (`blockEntryStyles`, always
 * `stacked`), with its tags after its description. The filter is the library
 * Tabs (underline, default size) in a `div.block-portfolio__filter[role=group]`
 * named by `filterLabel` (default "Category"). Its tabs' values are "all" and
 * each category's position ("0", "1", …), from blocks-core's `filterTabValue`
 * and `filterTabId`; it is always controlled, and only
 * the chosen tab's panel has content: the list, or `noResults`. The other
 * panels render empty. Filtering is blocks-core's `filterPortfolio`, after
 * `resolveFilterId`. The live region
 * (`p.block-portfolio__status[role=status]`) follows the group whenever there
 * is a filter, empty until the first change after mount, and then
 * `filterCountLabel(resultsLabel, count)`.
 */
import type {
  BlockAlign,
  BlockCategoryData,
  BlockGalleryAspectRatio,
  BlockImageData,
  BlockPadding,
  BlockPortfolioColumns,
  BlockPortfolioItemData,
  BlockPortfolioVariant,
  BlockTone,
  BlockWidth,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`, `noResults`. */
export type PortfolioCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: BlockPortfolioItemData[];
  variant?: BlockPortfolioVariant;
  columns?: BlockPortfolioColumns;
  aspectRatio?: BlockGalleryAspectRatio;
  align?: BlockAlign;
  filter?: { categories: BlockCategoryData[]; allLabel: string };
  filterLabel?: string;
  category?: string | null;
  defaultCategory?: string | null;
  resultsLabel?: string;
  tone?: BlockTone;
  padding?: BlockPadding;
  width?: BlockWidth;
  "aria-label"?: string;
  slots?: ParitySlots;
};

/** A flat picture of one colour, `width` by `height`, as a data URI. */
const picture = (fill: string, width: number, height: number, alt = ""): BlockImageData => ({
  src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'%3E%3Crect width='${width}' height='${height}' fill='%23${fill}'/%3E%3C/svg%3E`,
  alt,
  width,
  height,
});

export const PORTFOLIO_ITEMS: BlockPortfolioItemData[] = [
  // Linked, with every field, in two categories.
  {
    title: "Ottermill",
    href: "#ottermill",
    description: "A new identity for a river-freight company.",
    image: picture("d3ecec", 1600, 1200, "Teal hills by the sea"),
    categories: ["identity", "web"],
    tags: ["Identity", "2026"],
  },
  // An id, a tall image, one category, no tags.
  {
    id: "brightfern",
    title: "Brightfern",
    href: "#brightfern",
    description: "A shop that sells houseplants.",
    image: picture("dde8d5", 1200, 1600),
    categories: ["web"],
  },
  // No link and no description.
  {
    title: "Larkspur Quarterly",
    image: picture("f3d9c6", 1600, 1600),
    categories: ["print"],
    tags: ["Print"],
  },
  // No category: shown only under "all".
  {
    title: "Tidewell",
    href: "#tidewell",
    description: "Wayfinding for a swimming club.",
    image: picture("cfe3f1", 1600, 900),
  },
];

/** "Film" holds nothing, so choosing it shows `noResults`. */
export const PORTFOLIO_FILTER = {
  allLabel: "All work",
  categories: [
    { id: "identity", label: "Identity" },
    { id: "web", label: "Websites" },
    { id: "print", label: "Print" },
    { id: "film", label: "Film" },
  ],
};

const HEADING = {
  eyebrow: "Work",
  title: "Selected projects",
  description: "Identities, websites and print.",
};

const NO_RESULTS = { noResults: "Nothing here yet" };

export const PORTFOLIO_CASES: BlockCase<PortfolioCaseProps>[] = [
  { name: "default", props: { ...HEADING, items: PORTFOLIO_ITEMS } },
  { name: "variant/masonry", props: { ...HEADING, variant: "masonry", items: PORTFOLIO_ITEMS } },
  { name: "columns/2", props: { title: "Work", columns: 2, items: PORTFOLIO_ITEMS } },
  {
    name: "variant/masonry, columns/2",
    props: { title: "Work", variant: "masonry", columns: 2, items: PORTFOLIO_ITEMS },
  },
  {
    name: "aspectRatio/square",
    props: { title: "Work", aspectRatio: "square", items: PORTFOLIO_ITEMS },
  },
  {
    name: "aspectRatio/portrait",
    props: { title: "Work", aspectRatio: "portrait", items: PORTFOLIO_ITEMS },
  },
  {
    name: "filter",
    props: { ...HEADING, items: PORTFOLIO_ITEMS, filter: PORTFOLIO_FILTER, slots: NO_RESULTS },
  },
  {
    name: "filter, defaultCategory",
    props: {
      title: "Work",
      items: PORTFOLIO_ITEMS,
      filter: PORTFOLIO_FILTER,
      defaultCategory: "web",
      slots: NO_RESULTS,
    },
  },
  // A category that holds nothing.
  {
    name: "filter, no results",
    props: {
      title: "Work",
      items: PORTFOLIO_ITEMS,
      filter: PORTFOLIO_FILTER,
      defaultCategory: "film",
      slots: NO_RESULTS,
    },
  },
  // A category the filter doesn't list is all of them.
  {
    name: "filter, unknown category",
    props: {
      title: "Work",
      items: PORTFOLIO_ITEMS,
      filter: PORTFOLIO_FILTER,
      defaultCategory: "sound",
      slots: NO_RESULTS,
    },
  },
  {
    name: "filter, custom labels, masonry",
    props: {
      title: "Work",
      variant: "masonry",
      items: PORTFOLIO_ITEMS,
      filter: PORTFOLIO_FILTER,
      filterLabel: "Kind of work",
      resultsLabel: "{count} projects",
      slots: { ...NO_RESULTS, actions: "Start a project" },
    },
  },
  {
    name: "align/center",
    props: {
      ...HEADING,
      align: "center",
      items: PORTFOLIO_ITEMS,
      filter: PORTFOLIO_FILTER,
      slots: NO_RESULTS,
    },
  },
  // A category with no filter narrows nothing.
  {
    name: "defaultCategory, no filter",
    props: { title: "Work", defaultCategory: "web", items: PORTFOLIO_ITEMS },
  },
  // No projects and no filter: `noResults` in the body.
  { name: "no items", props: { title: "Work", items: [], slots: NO_RESULTS } },
  // No title: no SectionHeader, and the projects' titles are h2.
  { name: "no title", props: { "aria-label": "Work", items: PORTFOLIO_ITEMS } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, items: PORTFOLIO_ITEMS } },
  {
    name: "tone/inverse",
    props: {
      tone: "inverse",
      title: "Selected projects",
      items: PORTFOLIO_ITEMS,
      filter: PORTFOLIO_FILTER,
      slots: NO_RESULTS,
    },
  },
  {
    name: "padding/sm, width/md",
    props: { padding: "sm", width: "md", title: "Work", items: PORTFOLIO_ITEMS.slice(0, 2) },
  },
];
