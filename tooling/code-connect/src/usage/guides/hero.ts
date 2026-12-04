import type { UsageGuide } from "../types.js";

export const heroUsage: UsageGuide = {
  slug: "hero",
  codeName: "Hero",
  summary:
    "The top of a marketing page: its title, with a badge, a sentence or two, the main actions and a picture of the product. Centred, the picture sits under the text; aligned to the start, it moves beside the text on a wide page.",
  useWhen: [
    "The first section of a landing, product or campaign page.",
    "A page that has to say what it offers and what to do next before the reader scrolls.",
  ],
  avoid: [
    {
      text: "A section further down the page; it would be a second title competing with the first.",
      instead: ["split-section", "section"],
    },
    {
      text: "The top of a screen inside the product, where a title and its actions sit in a header.",
      instead: ["page-header"],
    },
  ],
  guidance: [
    {
      do: "Write a short title that says what the reader gets.",
      dont: "Put a whole sentence of detail in the title, so it wraps into a wall of display type.",
      example: "title",
    },
    {
      do: "Lead with one primary action, and at most one secondary beside it.",
      dont: "Offer three primary buttons, so none of them leads.",
      example: "actions",
    },
    {
      do: "Use one hero per page, at the top, so its title is the page's only `h1`.",
      dont: "Start a second section partway down the page with another hero.",
    },
    {
      do: 'Use `align="start"` for a square or tall picture, which sits well beside the text.',
      dont: "Centre the text over a narrow picture, leaving wide empty margins on either side of it.",
    },
  ],
  accessibility: [
    "The title is an `h1` unless `headingLevel` says otherwise. Set it lower only when something above the hero is the page's title.",
    "The section is named by its title, so it is a region landmark; pass `aria-label` or `aria-labelledby` to name it another way.",
    "The text comes first in the document at both alignments, so a screen reader meets the title before the picture.",
    'Give the picture an `alt` that says what it shows, or `alt=""` when the text already says everything it does.',
  ],
  content: [
    "Keep the title under ten words, and the description to one or two sentences that say how.",
    "Keep the badge to a word and a short line, such as a release and what it added.",
    "Label the primary action with what happens next, such as Start free trial.",
  ],
  related: [
    { slug: "split-section", when: "a section further down the page pairs text with a picture." },
    { slug: "tag-group", when: "the badge above the title announces something new." },
    { slug: "page-header", when: "the title tops a screen inside the product." },
  ],
};
