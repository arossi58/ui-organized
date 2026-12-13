import type { UsageGuide } from "../types.js";

export const featureTabsUsage: UsageGuide = {
  slug: "feature-tabs",
  codeName: "FeatureTabs",
  summary:
    "A product's features one at a time: a row of tabs over a panel of text beside a picture, or an accordion beside the open feature's picture. On a narrow screen each picture stacks with its text.",
  useWhen: [
    "Three to six features that each deserve a picture, too many to stack as split sections.",
    "A tour of a product where the reader picks what to look at next.",
  ],
  avoid: [
    {
      text: "Features a reader should take in at a glance, without choosing one.",
      instead: ["feature-grid"],
    },
    {
      text: "A single feature with a picture beside it.",
      instead: ["split-section"],
    },
    {
      text: "Questions and their answers, where any number may be open at once.",
      instead: ["faq"],
    },
  ],
  guidance: [
    {
      do: "Name each tab in a word or two, so the whole row fits.",
      dont: "Write a phrase in every tab, so the row scrolls on a phone and hides the last features.",
      example: "labels",
    },
    {
      do: "Title each panel with what the feature gives the reader.",
      dont: "Repeat the tab's label as the panel's title, so the heading says nothing new.",
      example: "title",
    },
    {
      do: "Use `accordion` when a sentence says enough, and `tabs` when a feature needs a title and a link.",
      dont: "Put a long description in an accordion panel, so the other items drop out of sight.",
    },
    {
      do: "Give every feature a picture, so the panel keeps its shape as the reader moves through them.",
      dont: "Leave one feature without a picture, so the layout jumps when it opens.",
    },
  ],
  accessibility: [
    "The tabs follow the tabs pattern: the arrow keys move between them, and only the open panel is in the page.",
    "In the accordion one item is always open, so a click on the open trigger leaves it open.",
    "Each panel's title is a heading one level below the section's. Set `headingLevel` to the section title's level.",
    "Give each picture `alt` text that says what it shows, or an empty `alt` when the text already says it.",
  ],
  content: [
    "Label each tab with the feature's name, in a word or two.",
    "Make the link say where it goes, such as See a sample report, rather than Learn more.",
  ],
  related: [
    { slug: "tabs", when: "the panels hold something other than a feature and its picture." },
    { slug: "accordion", when: "the items need no picture, or several may be open at once." },
  ],
};
