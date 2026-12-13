import type { UsageGuide } from "../types.js";

export const timelineUsage: UsageGuide = {
  slug: "timeline",
  codeName: "Timeline",
  summary:
    "A section of dated entries along a line, each with a title and a sentence or two: how something got where it is, or what comes next. Down the page, taking turns either side of a centred line, or across it.",
  useWhen: [
    "Telling the story of a product, a team or a project through the moments that shaped it.",
    "Showing a plan as a few dated milestones the reader can take in at a glance.",
    "A history where the order and the dates matter as much as what happened.",
  ],
  avoid: [
    {
      text: "Steps the reader takes themselves, one after another, to finish a task.",
      instead: ["steps"],
    },
    {
      text: "Features or facts with no dates, where the order means nothing.",
      instead: ["feature-grid"],
    },
    {
      text: "A long log of every change, which belongs in a table or a page of its own.",
      instead: ["data-table"],
    },
  ],
  guidance: [
    {
      do: "Date every entry the same way, such as a month and a year.",
      dont: "Mix a year here with a full date there, so the gaps between entries can't be compared.",
      example: "dates",
    },
    {
      do: "Keep each entry to a short title and a sentence about what changed.",
      dont: "Write a paragraph under every entry, so the line disappears under the text.",
      example: "short",
    },
    {
      do: "Pick the few moments that matter, between three and eight.",
      dont: "List every release, so the ones that changed things are lost among the rest.",
    },
    {
      do: "Set a horizontal timeline only when its entries are short enough to sit side by side.",
      dont: "Lay long entries across the page, so the reader scrolls sideways to read each one.",
    },
  ],
  accessibility: [
    "The entries are an ordered list, each date a time element with a machine-readable value when one is given, and each title a heading one level under the section's.",
    "A horizontal timeline too wide for the page scrolls in a group the keyboard can focus, named by the title or by `label`.",
    "With `reveal`, entries fade in as they scroll into view. Those already on screen never hide, and readers who prefer less motion see every entry at once.",
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
  ],
  content: [
    "Write each title as what happened, such as Dark mode, rather than as a date.",
    "Say Today or Next for an entry with no fixed date, and give it no machine-readable value.",
  ],
  related: [
    { slug: "steps", when: "the reader is working through the stages themselves." },
    { slug: "metrics", when: "a few numbers tell the story better than dates." },
  ],
};
