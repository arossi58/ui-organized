import type { UsageGuide } from "../types.js";

export const changelogUsage: UsageGuide = {
  slug: "changelog",
  codeName: "Changelog",
  summary:
    "A section listing a product's releases, newest first: each with its version, its date, a headline and what changed, sorted into added, changed, fixed, removed and security. On a wide page the version and date sit in a rail that stays in view while the release scrolls.",
  useWhen: [
    "A page of release notes that readers scan for what is new, or jump into for one version.",
    "Showing the last few releases on a product page, with a link to the rest.",
    "Any dated list of versions where each entry is a handful of short changes.",
  ],
  avoid: [
    {
      text: "The story of a product told through a few moments, where there are no versions.",
      instead: ["timeline"],
    },
    {
      text: "Announcing one release at the top of every page.",
      instead: ["banner"],
    },
    {
      text: "A long article about one release, which is a page of its own.",
      instead: ["prose"],
    },
  ],
  guidance: [
    {
      do: "Give every change its kind, so a reader looking for fixes finds them under one tag.",
      dont: "List changes with no kind, or as one line that says only that things improved.",
      example: "kinds",
    },
    {
      do: "Date every release, and write the date out in the same form each time.",
      dont: "Leave dates off, so nobody can tell a release from last week from one from last year.",
      example: "dated",
    },
    {
      do: "Write each change as one short sentence about what is different for the reader.",
      dont: "Paste commit messages or ticket numbers in as the changes.",
    },
    {
      do: "Keep the newest release first, and pass the releases already in that order.",
      dont: "Expect the block to sort them: it draws the order it is given.",
    },
    {
      do: "Put a release's longer notes, such as how to upgrade, in its content as rich text.",
      dont: "Stretch the summary to several paragraphs, so the changes sit far below the version.",
    },
  ],
  accessibility: [
    "The releases are an ordered list of articles, each version a heading one level under the section's, so a screen reader can move from release to release.",
    "Each version links to its own release, whose element takes the release's id or its version, so an address ending in the version lands on it.",
    "A date is a time element, and the link at the end of a change is an icon named for it: `changeLinkLabel`, then the change's text.",
    "The title names the section, so it is a region a screen reader can jump to. Without a title, pass `aria-label`.",
  ],
  content: [
    "The kinds have names by default (Added, Changed, Fixed, Removed, Security), the block's only words of its own. Replace any through `changeLabels`.",
    "Keep a badge to one word, such as Latest or Breaking.",
    "Write a headline that names the release's main change, not its version again.",
  ],
  related: [
    { slug: "timeline", when: "the entries are moments in a history, not versions." },
    { slug: "banner", when: "one release needs announcing across the site." },
    { slug: "prose", when: "a release's notes are long enough to be an article." },
  ],
};
