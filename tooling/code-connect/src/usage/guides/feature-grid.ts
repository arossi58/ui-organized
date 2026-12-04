import type { UsageGuide } from "../types.js";

export const featureGridUsage: UsageGuide = {
  slug: "feature-grid",
  codeName: "FeatureGrid",
  summary:
    "A heading over a grid of features: plain text with icons, a card each, or a bento of cards in different sizes. The columns step down as the section narrows, to one on a phone.",
  useWhen: [
    "Three to eight features of similar weight that a reader should be able to scan.",
    "A set of points, reasons or steps that each fit in a title and a sentence.",
    "A bento of a few features with pictures, where one or two deserve more room.",
  ],
  avoid: [
    {
      text: "One feature that needs a picture and a few paragraphs.",
      instead: ["split-section"],
    },
    {
      text: "A layout the variants don't cover, such as a grid of logos or a table of plans.",
      instead: ["section"],
    },
  ],
  guidance: [
    {
      do: "Keep each feature to a title and a sentence.",
      dont: "Write a paragraph under each feature, so the grid reads as a wall of text.",
      example: "length",
    },
    {
      do: "Give every feature an icon, or none of them.",
      dont: "Give some features an icon and not others, so the set looks unfinished.",
      example: "icons",
    },
    {
      do: "Fit the columns to the count: three or six features in three columns, four or eight in four.",
      dont: "Leave one feature alone on the last row, under a full row of three.",
    },
    {
      do: "Use `bento` when one or two features deserve a picture and more room than the rest.",
      dont: "Use `bento` for features of equal weight, so the different sizes suggest an order that isn't there.",
    },
  ],
  accessibility: [
    "The features are a list, so a screen reader says how many there are, in the order of `items` whatever their spans.",
    "Each feature's title is a heading one level below the section's, so the features appear in the page's outline. Set `headingLevel` to the section title's level.",
    "The icons are decorative and hidden from assistive technology; the title carries the meaning.",
    "The section is named by its title, so it is a region landmark; without a title, pass `aria-label`.",
  ],
  content: [
    "Name each feature by what it does, in two to four words.",
    "Make a feature's link say where it goes, such as Set up an export, rather than Learn more.",
  ],
  related: [
    { slug: "split-section", when: "one feature needs a large picture beside its text." },
    { slug: "section", when: "the layout needs a Grid of your own, such as a row of logos." },
    { slug: "featured-icon", when: "choosing the icons, which FeatureGrid draws in one." },
  ],
};
