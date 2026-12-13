import type { UsageGuide } from "../types.js";

export const categoryFiltersUsage: UsageGuide = {
  slug: "category-filters",
  codeName: "CategoryFilters",
  summary:
    "The filters beside a list of products: groups of checkboxes, radios and ranges that open and close, with what is chosen shown as chips that can be removed. Where there is no room it folds behind a button into a Sheet.",
  useWhen: [
    "A list is long enough that a reader wants to narrow it by more than one thing at once.",
    "The filters should stay in view beside the list on a wide screen and step out of the way on a narrow one.",
  ],
  avoid: [
    {
      text: "One set of categories over a short list.",
      instead: ["segmented-control", "tabs"],
    },
    {
      text: "Finding one thing by its name.",
      instead: ["search-input"],
    },
    {
      text: "Putting a list in a different order.",
      instead: ["select"],
    },
  ],
  guidance: [
    {
      do: "Give each option its `count`, and disable one that would leave nothing.",
      dont: "Leave out the counts, so a reader ticks a box to find out it leads nowhere.",
      example: "counts",
    },
    {
      do: "Keep the chips and pass a `clearLabel`, so what is chosen can be seen and undone in one place.",
      dont: "Turn the chips off with no way to clear, so a reader has to hunt through every group for what is ticked.",
      example: "active",
    },
    {
      do: "Use a `radio` group where only one answer makes sense, such as a lowest rating.",
      dont: "Offer checkboxes for answers that rule each other out.",
      example: "single",
    },
    {
      do: "Pass `resultsLabel` after every change, so the count is seen in the Sheet and heard everywhere.",
      dont: "Leave a reader to close the Sheet to find out whether anything is left.",
    },
    {
      do: "Hold a request back until a range has stopped moving: it reports as it is dragged.",
      dont: "Fetch on every change of a slider.",
    },
  ],
  accessibility: [
    "The panel is a group named by `title`, and each filter group is a region under its own heading, one level below the title.",
    "The trigger's count and each chip's remove button are read in words, from `activeCountLabel` and `removeLabel`.",
    "When a chip or the clear button goes, focus moves to the next chip or to the title, and the Sheet returns focus to its trigger.",
    "`resultsLabel` is announced politely after it changes, and a range is two sliders, named by `rangeMinLabel` and `rangeMaxLabel`, that stop at each other.",
  ],
  content: [
    "Label a group by what it narrows, such as Size or Price, in a word or two.",
    "Write `resultsLabel` as a count and a noun, and keep the noun the same as the list's.",
    "Put the unit in a range's `valueLabel`, so each end reads as an amount.",
  ],
  related: [
    { slug: "sheet", when: "a panel from the edge for something other than filters." },
    { slug: "accordion", when: "groups that open and close with content of your own." },
    { slug: "range", when: "one slider outside a filter." },
  ],
};
