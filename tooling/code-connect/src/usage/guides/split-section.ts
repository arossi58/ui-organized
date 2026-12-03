import type { UsageGuide } from "../types.js";

export const splitSectionUsage: UsageGuide = {
  slug: "split-section",
  codeName: "SplitSection",
  summary:
    "A marketing section with its heading and text on one side and a picture, video or component on the other. The two sit side by side on a wide page and stack, text first, on a narrow one.",
  useWhen: [
    "One feature or idea that a screenshot, illustration or short video shows better than words alone.",
    "A sign-up form or a set of questions that belongs beside the heading that introduces it.",
    "A run of sections down a page, alternating the media's side so the page zigzags.",
  ],
  avoid: [
    {
      text: "A section with no media, or only a decorative one; the text reads better across the full width.",
      instead: ["section"],
    },
    {
      text: "Three or more features of equal weight, each with its own picture.",
      instead: ["section", "card"],
    },
  ],
  guidance: [
    {
      do: "Give the section one primary action, and at most one secondary beside it.",
      dont: "Line up three primary buttons under the text, so none of them leads.",
      example: "actions",
    },
    {
      do: "Keep the text to a heading, a sentence and up to three short points.",
      dont: "Write paragraphs under the heading, so the text runs far past the media beside it.",
      example: "length",
    },
    {
      do: "Alternate `mediaPosition` between `end` and `start` down a page, so each section starts on a new side.",
      dont: "Put the media on the same side of three sections in a row, so the page reads as one long column.",
    },
    {
      do: 'Use `mediaPosition="top"` for a wide screenshot, so it keeps the full width of the section.',
      dont: "Squeeze a wide screenshot into half the section, so its detail is too small to read.",
    },
  ],
  accessibility: [
    "The section is named by its title, so it is a region landmark; pass `aria-label` or `aria-labelledby` to name it another way.",
    "The text comes first in the document for `start` and `end`, so a screen reader meets the heading before the media; only `top` puts the media first.",
    'Give an image an `alt` that says what it shows, or `alt=""` when the text already says everything it does.',
  ],
  content: [
    "Write the title as what the reader gets, and let the eyebrow name the feature.",
    "Keep each point under the heading to one line.",
  ],
  related: [
    { slug: "section", when: "the content has no media, or needs its own layout." },
    {
      slug: "accordion",
      when: "the media is a set of questions and answers, beside the heading that introduces them.",
    },
  ],
};
