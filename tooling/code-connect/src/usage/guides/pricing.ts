import type { UsageGuide } from "../types.js";

export const pricingUsage: UsageGuide = {
  slug: "pricing",
  codeName: "Pricing",
  summary:
    "A heading over a card per plan, each with its price, what it includes and a button. With a monthly and a yearly price, a switch above the plans changes every price at once. Amounts arrive formatted, so the block does no currency maths.",
  useWhen: [
    "A page that sets two to four plans side by side, so a reader can compare them and choose one.",
    "Plans billed by the month or the year, where the reader should see both.",
  ],
  avoid: [
    {
      text: "A comparison of many features across plans, row by row.",
      instead: ["comparison-table"],
    },
    {
      text: "A single price in the middle of a page, next to what it buys.",
      instead: ["split-section", "card"],
    },
  ],
  guidance: [
    {
      do: "Raise one plan, the one most readers should choose.",
      dont: "Raise two plans, so neither stands out and the reader has no lead.",
      example: "highlight",
    },
    {
      do: "Give every amount its unit, such as / month or per seat.",
      dont: "Show a bare amount, so the reader can't tell whether it is monthly, yearly or once.",
      example: "unit",
    },
    {
      do: "Keep one unit in every period: a monthly figure, with the yearly total in the note.",
      dont: "Show a monthly price in one period and a yearly total in the other, so switching seems to multiply the price.",
    },
    {
      do: "Label each button with the plan or what happens, such as Choose Growth.",
      dont: "Label every button Get started, so a screen reader's list of buttons can't tell them apart.",
    },
  ],
  accessibility: [
    "The plans are a list, and each name is a heading one level below the section's title. Set `headingLevel` to the section title's level.",
    "The period switch is a radio group named Billing period; pass `periodLabel` to rename it. Choosing a period changes every price in place.",
    "The checks are decorative and hidden from assistive technology, so write each feature to read on its own.",
    "The section is named by its title, so it is a region landmark; without a title, pass `aria-label`.",
  ],
  content: [
    "Name each plan in a word, and say who it is for in its description.",
    "Format amounts yourself, in the reader's currency, with `Intl.NumberFormat` or your billing system's strings.",
    "Keep features to short phrases, and lead with what a plan adds to the one before.",
  ],
  related: [
    {
      slug: "segmented-control",
      when: "a switch between periods is needed outside a Pricing block.",
    },
    { slug: "card", when: "a single plan sits on its own, away from the others." },
    { slug: "feature-grid", when: "the section sets out what the product does, with no prices." },
    {
      slug: "comparison-table",
      when: "the plans need comparing feature by feature, under the cards.",
    },
  ],
};
