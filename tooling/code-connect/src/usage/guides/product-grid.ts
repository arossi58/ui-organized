import type { UsageGuide } from "../types.js";

export const productGridUsage: UsageGuide = {
  slug: "product-grid",
  codeName: "ProductGrid",
  summary:
    "A heading and a toolbar over a list of products, each drawn as a ProductCard, in equal cards or a row each. The toolbar holds a count in your words, a slot and a sort. The block shows the products it is given and reports the chosen order.",
  useWhen: [
    "A category or a search result: many products a buyer scans, sorts and opens.",
    "A few related products under a product's own page.",
    "Products compared by their facts rather than their pictures, with `list`.",
  ],
  avoid: [
    {
      text: "One product placed on its own.",
      instead: ["product-card"],
    },
    {
      text: "Rows of records with columns to sort and compare.",
      instead: ["data-table"],
    },
    {
      text: "Plans compared by price and what each includes.",
      instead: ["pricing", "comparison-table"],
    },
    {
      text: "Pictures with no price and nothing to add.",
      instead: ["gallery"],
    },
  ],
  guidance: [
    {
      do: "Keep `countLabel` to the count, in a few words.",
      dont: "Put a sentence about the filters and the order in the count, which is read aloud in full on every change once `announceCount` is set.",
      example: "count",
    },
    {
      do: "Pass a `noProducts` that says why the list is empty and what to try.",
      dont: "Leave a heading and a sort over nothing, so the buyer wonders whether the page broke.",
      example: "empty",
    },
    {
      do: "Sort `products` yourself when `onSortChange` reports a new order, and pass the page you want shown.",
      dont: "Expect the block to sort, page or filter what it is given.",
    },
    {
      do: "Set `addingId` to the product whose request is running, so its button shows as pending.",
      dont: "Disable every add button while one request runs.",
    },
  ],
  accessibility: [
    "The products are a list of articles, so a screen reader hears how many there are. Each title is a heading one level below the section's.",
    "The count is plain text unless `announceCount` makes it a polite live region, for a page where nothing else, such as CategoryFilters, announces the result.",
    "The sort is named by `sort.label`, which is not drawn. Choosing an order moves no focus.",
    "Each add button is described by its product's title. The section is named by its title, or by `aria-label` without one.",
  ],
  content: [
    'Write the count as you want it read, such as "24 products". The block has no words of its own.',
    'Name each order by what comes first, such as "Price, low to high".',
  ],
  related: [
    { slug: "product-card", when: "you want one product, or a layout of your own." },
    { slug: "pagination", when: "the list runs to more than one page. Put it in `footer`." },
    {
      slug: "collection-header",
      when: "the page needs a title, a search and a category filter above the list.",
    },
  ],
};
