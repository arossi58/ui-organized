import type { UsageGuide } from "../types.js";

export const comparisonTableUsage: UsageGuide = {
  slug: "comparison-table",
  codeName: "ComparisonTable",
  summary:
    "A heading over a table of what each plan includes: a column a plan, a row a feature, and the features in named groups. A check or a dash says whether a plan has a feature, and anything else, such as an amount, is shown as written.",
  useWhen: [
    "Setting out, feature by feature, what each plan includes, usually under the plans themselves.",
    "Showing a reader deciding between two plans what moving up one would add.",
  ],
  avoid: [
    {
      text: "Choosing a plan by its price and a few highlights.",
      instead: ["pricing"],
    },
    {
      text: "Records a reader sorts, filters or pages through.",
      instead: ["data-table"],
    },
    {
      text: "The facts about one thing, each label beside its value.",
      instead: ["description-list"],
    },
  ],
  guidance: [
    {
      do: "Use a check or a dash for whether a plan has a feature, and words only where plans differ by how much.",
      dont: "Write Yes and No in every cell, so the differences don't stand out.",
      example: "marks",
    },
    {
      do: "Sort the features into a few groups under short names, so the reader can find a row.",
      dont: "List every feature in one long run, so the reader reads it all to find one.",
      example: "groups",
    },
    {
      do: "Keep the plans in the order they appear in elsewhere on the page.",
      dont: "Reorder the plans here, so the reader's eye lands on the wrong column.",
    },
    {
      do: "Highlight one plan at most, the one most readers should choose.",
      dont: "Highlight several plans, so none of them stands out.",
    },
  ],
  accessibility: [
    "It is a real table: each plan heads its column and each feature its row, so a screen reader reads every value with both.",
    "A check and a dash are hidden from screen readers and read as Included and Not included. Change the words with `includedLabel` and `excludedLabel`.",
    "When the plans don't fit, the table scrolls sideways in a group a keyboard can focus and scroll, with the features held at the start.",
    "The title names the section, and the table through its caption. Without a title, give the section an `aria-label` and the table a `caption`.",
  ],
  content: [
    "Name each feature the way a reader would say it, such as Version history.",
    "Write amounts the same way in every column, such as 7 days, 90 days and Forever.",
  ],
  related: [
    { slug: "pricing", when: "the reader is choosing a plan, not comparing features." },
    { slug: "data-table", when: "the rows are records to sort and filter." },
  ],
};
