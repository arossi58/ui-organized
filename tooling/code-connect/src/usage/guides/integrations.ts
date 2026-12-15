import type { UsageGuide } from "../types.js";

export const integrationsUsage: UsageGuide = {
  slug: "integrations",
  codeName: "Integrations",
  summary:
    "A heading over the products something connects to, as tiles of logo and name or as cards with a sentence and a link. A category filter and a search narrow a long list.",
  useWhen: [
    "Showing the services a product connects to, so a reader can check that theirs is there.",
    "A directory of add-ons long enough that a reader wants to filter or search it.",
  ],
  avoid: [
    {
      text: "Customers or partners a reader would recognise but not choose between.",
      instead: ["logo-cloud"],
    },
    {
      text: "The features of the product itself.",
      instead: ["feature-grid"],
    },
  ],
  guidance: [
    {
      do: "Add the filter and the search once the list is long enough to need them.",
      dont: "Put a filter and a search over three integrations, so the controls outweigh the list.",
      example: "controls",
    },
    {
      do: "Pass a `noResults` that helps, such as a way to ask for the missing integration.",
      dont: "Leave an empty space when a search finds nothing, so the reader wonders whether the page broke.",
      example: "empty",
    },
    {
      do: "Use `cards` when a name alone does not say what connecting it does.",
      dont: "Show tiles of names a reader won't recognise, so they must open each one to learn what it is.",
      example: "cards",
    },
    {
      do: "Name categories by the job they do, such as Messages or Files.",
      dont: "Add a category called Other, so readers have to guess where to look.",
    },
  ],
  accessibility: [
    "The filter is a radio group named by `filterLabel`, Category by default, and the search field is named by `search.label`.",
    "After each change a polite live region reads `resultsLabel` with the count, such as Results: 3.",
    "A tile with an `action` is one link named by its integration, and a tile without one is plain text.",
    "Each card's name is a heading one level below the section's. Set `headingLevel` to the section title's level.",
  ],
  content: [
    "Write each name the way its maker writes it.",
    "Keep a card's description to one sentence on what connecting it does.",
  ],
  related: [
    { slug: "segmented-control", when: "filtering a list of your own, outside a block." },
    { slug: "search-input", when: "searching something other than a list of integrations." },
  ],
};
