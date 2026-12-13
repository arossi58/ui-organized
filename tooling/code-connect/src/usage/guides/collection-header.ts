import type { UsageGuide } from "../types.js";

export const collectionHeaderUsage: UsageGuide = {
  slug: "collection-header",
  codeName: "CollectionHeader",
  summary:
    "The top of a page that lists many entries of one kind: its heading, one featured entry, and a tab per category and a search box that narrow the list the page puts under it.",
  useWhen: [
    "Opening a page that lists entries of one kind, such as articles, open roles, events or projects.",
    "A list long enough that a reader wants to narrow it by category or search it.",
    "Putting one entry ahead of the rest, above the filter.",
  ],
  avoid: [
    {
      text: "The top of a single entry's own page.",
      instead: ["detail-header"],
    },
    {
      text: "The opening of a landing page, with a pitch and a picture of the product.",
      instead: ["hero"],
    },
    {
      text: "The heading of a screen inside an app, with its actions.",
      instead: ["page-header"],
    },
    {
      text: "Switching between different content in place, where each tab has a panel of its own.",
      instead: ["tabs"],
    },
  ],
  guidance: [
    {
      do: "Keep the categories to a handful with short names, so every tab shows at once.",
      dont: "List so many categories that the tabs scroll and most of them start out of sight.",
      example: "categories",
    },
    {
      do: "Feature one entry, and let the list carry the rest.",
      dont: "Stack several featured entries, so the filter and the list start a screen down.",
      example: "featured",
    },
    {
      do: "Put the list straight under the header, and narrow it by the header's category and search text.",
      dont: "Show tabs that change nothing the reader can see, or a search that only works on another page.",
    },
    {
      do: "Have the list say how many entries are left after each change, in a polite live region.",
      dont: "Leave a screen reader user guessing whether choosing a tab did anything.",
    },
  ],
  accessibility: [
    "The title is the page's `h1` by default. Set `headingLevel` when the page already has one.",
    "The filter is a group named by `filterLabel`, Category by default, and the search field is named by `search.label`.",
    "The tabs are one stop in the tab order, and the arrow keys move between them.",
    "The block has no list, so it announces nothing: the list under it must say what each change left.",
  ],
  content: [
    "Name each category by what a reader looks for, such as Guides, and the first tab for everything, such as All posts.",
    "Say what the search covers in its placeholder, such as Search posts.",
  ],
  related: [
    { slug: "detail-header", when: "the page is about one entry rather than a list of them." },
    { slug: "search-input", when: "a search stands on its own, outside a page's heading." },
  ],
};
