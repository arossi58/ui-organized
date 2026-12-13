import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CategoryFilters,
  ProductGrid,
  type CategoryFiltersGroup,
  type CategoryFiltersValue,
} from "@ui-organized/react-blocks";
import { PRODUCTS } from "../productData";

const GROUPS: CategoryFiltersGroup[] = [
  {
    type: "checkbox",
    id: "kind",
    label: "Kind",
    options: [
      { value: "planters", label: "Planters", count: 12 },
      { value: "tools", label: "Tools", count: 8 },
      { value: "seeds", label: "Seeds", count: 24 },
      { value: "books", label: "Books", count: 0, disabled: true },
    ],
  },
  {
    type: "radio",
    id: "rating",
    label: "Rating",
    options: [
      { value: "4", label: "4 stars and up" },
      { value: "3", label: "3 stars and up" },
      { value: "2", label: "2 stars and up" },
    ],
  },
  // eslint-disable-next-line no-template-curly-in-string -- a dollar sign, then the {value} placeholder
  { type: "range", id: "price", label: "Price", min: 0, max: 80, step: 5, valueLabel: "${value}" },
];

const CHOSEN: CategoryFiltersValue = {
  kind: ["planters", "seeds"],
  rating: ["4"],
  price: [10, 60],
};

/** Stands for the list the filters narrow. */
const Results = ({ children = "The products go here" }: { children?: string }) => (
  <div
    style={{
      display: "grid",
      placeItems: "center",
      minBlockSize: "24rem",
      border: "1px dashed var(--color-border-primary)",
      borderRadius: "var(--border-radius-05)",
      color: "var(--color-content-secondary)",
      fontFamily: "var(--type-font-body)",
    }}
  >
    {children}
  </div>
);

/** The docs page pads its stage; a story is the whole window, so it brings its own gutter. */
const frame = { padding: "var(--spacing-space-06)" } as const;

const meta: Meta<typeof CategoryFilters> = {
  title: "Components/Blocks/CategoryFilters",
  component: CategoryFilters,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The filters beside a list of products, in place where there is room and in a Sheet where there isn't.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["responsive", "inline"] },
    headingLevel: { control: "inline-radio", options: [1, 2, 3, 4, 5, 6] },
  },
  decorators: [(Story) => <div style={frame}>{Story()}</div>],
};

export default meta;
type Story = StoryObj<typeof CategoryFilters>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "responsive",
    title: "Filters",
    headingLevel: 2,
    triggerLabel: "Filters",
    applyLabel: "Show results",
    clearLabel: "Clear all",
    showActive: true,
    groups: GROUPS,
    defaultValue: CHOSEN,
    resultsLabel: "18 products",
    children: <Results />,
  },
};

/** Beside what it filters: in place from 60rem, and behind its button below that. */
export const Default: Story = {
  render: () => (
    <CategoryFilters
      data-testid="category-filters"
      title="Filters"
      triggerLabel="Filters"
      applyLabel="Show results"
      clearLabel="Clear all"
      groups={GROUPS}
      defaultValue={CHOSEN}
      resultsLabel="18 products"
    >
      <Results />
    </CategoryFilters>
  ),
};

/**
 * Over a ProductGrid, which brings no band of its own (`padding="none"`,
 * `width="full"`). The grid starts where the panel and the button do, and
 * beside the panel it always has room for two products across.
 */
export const WithProducts: Story = {
  render: () => (
    <CategoryFilters
      data-testid="category-filters-products"
      title="Filters"
      triggerLabel="Filters"
      applyLabel="Show results"
      clearLabel="Clear all"
      groups={GROUPS}
      defaultValue={CHOSEN}
      resultsLabel="6 products"
    >
      <ProductGrid
        aria-label="Products"
        padding="none"
        width="full"
        tone="none"
        products={PRODUCTS}
        addLabel="Add to cart"
        unavailableLabel="Sold out"
        countLabel="6 products"
      />
    </CategoryFilters>
  ),
};

/** Nothing chosen yet: no chips, no count in the button and no "clear". */
export const Empty: Story = {
  render: () => (
    <CategoryFilters
      data-testid="category-filters-empty"
      title="Filters"
      triggerLabel="Filters"
      applyLabel="Show results"
      clearLabel="Clear all"
      groups={GROUPS}
    >
      <Results />
    </CategoryFilters>
  ),
};

/** `inline`: the panel alone, always in place, in a column the page gives it. */
export const Inline: Story = {
  render: () => (
    <div style={{ maxInlineSize: "18rem" }}>
      <CategoryFilters
        data-testid="category-filters-inline"
        variant="inline"
        render={<aside />}
        title="Filters"
        headingLevel={3}
        clearLabel="Clear all"
        groups={GROUPS}
        defaultValue={{ kind: ["tools"] }}
      />
    </div>
  ),
};

/** In a narrow column a responsive block is its button, with the count of what is chosen. */
export const Narrow: Story = {
  render: () => (
    <div style={{ maxInlineSize: "22rem" }}>
      <CategoryFilters
        data-testid="category-filters-narrow"
        title="Filters"
        triggerLabel="Filters"
        applyLabel="Show results"
        clearLabel="Clear all"
        groups={GROUPS}
        defaultValue={CHOSEN}
        resultsLabel="18 products"
      >
        <Results />
      </CategoryFilters>
    </div>
  ),
};

/**
 * The caller's side of it: the value is held outside, and the count it passes
 * back is what the Sheet's foot shows and a screen reader hears.
 */
export const Controlled: Story = {
  render: function ControlledCategoryFilters() {
    const [value, setValue] = useState<CategoryFiltersValue>({});
    const chosen = Object.values(value).flat().length;
    const left = Math.max(44 - chosen * 7, 2);
    return (
      <CategoryFilters
        data-testid="category-filters-controlled"
        title="Filters"
        triggerLabel="Filters"
        applyLabel="Show results"
        clearLabel="Clear all"
        groups={GROUPS}
        value={value}
        onFiltersChange={setValue}
        resultsLabel={`${left} products`}
      >
        <Results>{`${left} products`}</Results>
      </CategoryFilters>
    );
  },
};
