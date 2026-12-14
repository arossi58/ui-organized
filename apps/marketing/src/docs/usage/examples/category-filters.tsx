import { CategoryFilters, type CategoryFiltersGroup } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// `inline`, so each card shows the panel itself rather than the button it folds behind.

const kind: CategoryFiltersGroup = {
  type: "checkbox",
  id: "kind",
  label: "Kind",
  options: [
    { value: "planters", label: "Planters", count: 12 },
    { value: "tools", label: "Tools", count: 8 },
    { value: "books", label: "Books", count: 0, disabled: true },
  ],
};

/** The same options with nothing to say how many each leaves. */
const uncounted: CategoryFiltersGroup = {
  ...kind,
  options: kind.options.map(({ value, label }) => ({ value, label })),
};

const rating = {
  id: "rating",
  label: "Rating",
  options: [
    { value: "4", label: "4 stars and up" },
    { value: "3", label: "3 stars and up" },
  ],
};

const base = { variant: "inline", headingLevel: 3, title: "Filters" } as const;

export const categoryFiltersExamples: UsageExampleSet = {
  counts: {
    Do: () => <CategoryFilters {...base} groups={[kind]} />,
    // Books leads nowhere, and nothing says so until it is ticked.
    Dont: () => <CategoryFilters {...base} groups={[uncounted]} />,
  },

  active: {
    Do: () => (
      <CategoryFilters
        {...base}
        groups={[kind]}
        defaultValue={{ kind: ["planters", "tools"] }}
        clearLabel="Clear all"
      />
    ),
    // What is chosen is only in the boxes, and each has to be unticked by hand.
    Dont: () => (
      <CategoryFilters
        {...base}
        groups={[kind]}
        defaultValue={{ kind: ["planters", "tools"] }}
        showActive={false}
      />
    ),
  },

  single: {
    Do: () => (
      <CategoryFilters
        {...base}
        groups={[{ type: "radio", ...rating }]}
        defaultValue={{ rating: ["4"] }}
        showActive={false}
      />
    ),
    // Both ticked: "4 and up" already holds everything "3 and up" adds to it.
    Dont: () => (
      <CategoryFilters
        {...base}
        groups={[{ type: "checkbox", ...rating }]}
        defaultValue={{ rating: ["4", "3"] }}
        showActive={false}
      />
    ),
  },
};
