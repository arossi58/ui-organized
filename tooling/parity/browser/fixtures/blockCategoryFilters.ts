/**
 * The cases CategoryFilters is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package.
 *
 * Slot content follows blockMarketing.ts's "Slot content" rules exactly:
 * `props.slots` maps a slot name to text, a present slot renders as
 * `<div class="parity-slot" data-slot="<name>">text</div>`, and an absent one
 * passes nothing. CategoryFilters has one slot, `children`: the content the
 * panel sits beside. With it the root has `block-category-filters--with-content`
 * and a `block-category-filters__content` wrapper; without it, neither.
 *
 * Every other piece of text is a string: React's widening of `title`,
 * `triggerLabel`, `applyLabel` and `clearLabel` to a node is React's own.
 * `as` stands for React's `render`, as in `blockLayout.ts`, and `className` is
 * React's spelling, which the harness renames `class` elsewhere. Callbacks are not
 * in these cases; the block keeps its own value without one, and that is what
 * the scenarios drive.
 *
 * `variant: "responsive"` (the default) renders the panel in place and a
 * trigger beside it, and CSS shows one or the other by the block's own width:
 * both are in the markup at every width. Its Sheet is rendered only while
 * open, so these static cases capture it closed and the browser scenarios
 * open it. `resultsLabel` is announced only after it changes, so its status
 * region is empty in every static case that has one.
 */
import type { BlockCategoryFiltersVariant, BlockFilterGroupData } from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `children` (the content the panel sits beside). */
export type CategoryFiltersCaseProps = {
  groups: BlockFilterGroupData[];
  value?: Record<string, string[] | [number, number]>;
  defaultValue?: Record<string, string[] | [number, number]>;
  variant?: BlockCategoryFiltersVariant;
  title: string;
  headingLevel?: HeadingLevel;
  triggerLabel?: string;
  applyLabel?: string;
  clearLabel?: string;
  showActive?: boolean;
  removeLabel?: string;
  activeCountLabel?: string;
  rangeMinLabel?: string;
  rangeMaxLabel?: string;
  resultsLabel?: string;
  as?: string;
  className?: string;
  slots?: ParitySlots;
};

/** Any number may be ticked. The last matches nothing and can't be. */
export const FILTERS_KIND: BlockFilterGroupData = {
  type: "checkbox",
  id: "kind",
  label: "Kind",
  options: [
    { value: "planters", label: "Planters", count: 12 },
    { value: "seeds", label: "Seeds", count: 24 },
    { value: "tools", label: "Tools", count: 8 },
    { value: "books", label: "Books", count: 0, disabled: true },
  ],
};

/** One choice. No counts, so each label is the option's alone. */
export const FILTERS_RATING: BlockFilterGroupData = {
  type: "radio",
  id: "rating",
  label: "Rating",
  options: [
    { value: "4", label: "4 stars and up" },
    { value: "3", label: "3 stars and up" },
    { value: "2", label: "2 stars and up", disabled: true },
  ],
};

/** Two sliders, in steps of 5, each end read as an amount. */
export const FILTERS_PRICE: BlockFilterGroupData = {
  type: "range",
  id: "price",
  label: "Price",
  min: 0,
  max: 80,
  step: 5,
  // eslint-disable-next-line no-template-curly-in-string -- a dollar sign, then the {value} placeholder
  valueLabel: "${value}",
};

export const FILTERS_GROUPS: BlockFilterGroupData[] = [FILTERS_KIND, FILTERS_RATING, FILTERS_PRICE];

/** Four chips: two kinds, a rating and a range. */
export const FILTERS_CHOSEN: Record<string, string[] | [number, number]> = {
  kind: ["planters", "seeds"],
  rating: ["4"],
  price: [10, 60],
};

const SHEET = { triggerLabel: "Filters", applyLabel: "Show results" };

export const CATEGORY_FILTERS_CASES: BlockCase<CategoryFiltersCaseProps>[] = [
  // Responsive, beside content, with four filters chosen: the trigger with
  // its count, the panel with its chips and clear button, and an empty status.
  {
    name: "default",
    props: {
      ...SHEET,
      title: "Filters",
      groups: FILTERS_GROUPS,
      defaultValue: FILTERS_CHOSEN,
      clearLabel: "Clear all",
      resultsLabel: "18 products",
      slots: { children: "The products" },
    },
  },
  // The same, held under the block's 60rem step by the harness's
  // `parity-narrow` class (harness.css), so the trigger is the half that
  // shows. The markup differs from "default" by the class alone; the Sheet
  // scenarios run on this case, since a hidden trigger can't be pressed.
  {
    name: "narrow",
    props: {
      ...SHEET,
      className: "parity-narrow",
      title: "Filters",
      groups: FILTERS_GROUPS,
      defaultValue: FILTERS_CHOSEN,
      clearLabel: "Clear all",
      resultsLabel: "18 products",
      slots: { children: "The products" },
    },
  },
  // Nothing chosen: no count on the trigger, no chips and no clear button,
  // though there is a `clearLabel`. No `resultsLabel`, so no status region.
  {
    name: "nothing chosen",
    props: {
      ...SHEET,
      title: "Filters",
      groups: FILTERS_GROUPS,
      clearLabel: "Clear all",
      slots: { children: "The products" },
    },
  },
  // No content beside it: no `--with-content` and no content wrapper.
  {
    name: "no children",
    props: {
      ...SHEET,
      title: "Filters",
      groups: [FILTERS_KIND],
      defaultValue: { kind: ["tools"] },
    },
  },
  // Only the panel: no Sheet, no trigger, and none of their labels.
  {
    name: "variant/inline",
    props: {
      variant: "inline",
      title: "Filters",
      groups: FILTERS_GROUPS,
      defaultValue: FILTERS_CHOSEN,
      clearLabel: "Clear all",
    },
  },
  // The caller's value, which nothing in the block changes. A value no group
  // has ("hats"), and a key no group has, are not chips.
  {
    name: "variant/inline, value",
    props: {
      variant: "inline",
      title: "Filters",
      groups: FILTERS_GROUPS,
      value: { kind: ["seeds", "hats"], colour: ["red"], price: [0, 40] },
    },
  },
  // Chosen, but no chips: the clear button is still there. No `clearLabel`
  // in the next case, so chips without a clear button.
  {
    name: "variant/inline, showActive/false",
    props: {
      variant: "inline",
      title: "Filters",
      groups: [FILTERS_KIND, FILTERS_RATING],
      defaultValue: { kind: ["planters"], rating: ["3"] },
      showActive: false,
      clearLabel: "Clear all",
    },
  },
  {
    name: "variant/inline, no clearLabel",
    props: {
      variant: "inline",
      title: "Filters",
      groups: [FILTERS_KIND, FILTERS_RATING],
      defaultValue: { kind: ["planters"], rating: ["3"] },
    },
  },
  // The title an h4, so each group's heading is an h5; every `*Label` in
  // other words; a range with neither a step nor words around its ends.
  {
    name: "variant/inline, headingLevel/4, labels",
    props: {
      variant: "inline",
      title: "Narrow the list",
      headingLevel: 4,
      groups: [FILTERS_KIND, { type: "range", id: "weight", label: "Weight", min: 1, max: 9 }],
      defaultValue: { kind: ["tools"], weight: [2, 5] },
      removeLabel: "Take off {label}",
      rangeMinLabel: "Lightest",
      rangeMaxLabel: "Heaviest",
    },
  },
  // A group's heading stops at h6.
  {
    name: "variant/inline, headingLevel/6",
    props: { variant: "inline", title: "Filters", headingLevel: 6, groups: [FILTERS_RATING] },
  },
  // In the element and with the class the caller chose.
  {
    name: "variant/inline, as/aside, className",
    props: {
      variant: "inline",
      as: "aside",
      className: "shop-filters",
      title: "Filters",
      groups: [FILTERS_KIND],
    },
  },
  // The trigger's count in other words.
  {
    name: "activeCountLabel",
    props: {
      ...SHEET,
      title: "Filters",
      groups: FILTERS_GROUPS,
      defaultValue: FILTERS_CHOSEN,
      activeCountLabel: "{count} chosen",
    },
  },
  { name: "no groups", props: { variant: "inline", title: "Filters", groups: [] } },
];
