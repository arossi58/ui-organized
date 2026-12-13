import type { UsageGuide } from "../types.js";

export const detailHeaderUsage: UsageGuide = {
  slug: "detail-header",
  codeName: "DetailHeader",
  summary:
    "The top of one entry's page, such as an article, an event or a project write-up: a trail back to its list, tags, the title, who wrote it and when, a row of facts, a countdown, actions and a cover image.",
  useWhen: [
    "Opening the page of one entry that belongs to a list, with a trail back to that list.",
    "An entry with an author and a date, or a few facts a reader wants before reading on.",
    "An entry that happens at a set time, with a countdown to its start and a way to sign up.",
  ],
  avoid: [
    {
      text: "The top of the page that lists the entries.",
      instead: ["collection-header"],
    },
    {
      text: "The opening of a landing page, which sells a product rather than introducing an entry.",
      instead: ["hero"],
    },
    {
      text: "The heading of a screen inside an app, with its actions.",
      instead: ["page-header"],
    },
  ],
  guidance: [
    {
      do: "Use `cover` for a picture that sets a mood, and `stacked` or `split` for one the reader needs to see.",
      dont: "Lay the text over a picture the reader came for, so the scrim and the title hide it.",
      example: "cover",
    },
    {
      do: "Keep the facts to a few short values, such as a date, a place and a price.",
      dont: "Put sentences in the row of facts, so it reads as a second lead.",
      example: "meta",
    },
    {
      do: "End the trail with the current page, and link every step before it.",
      dont: "Leave the entry's own list out of the trail, so the reader has no way back to it.",
    },
    {
      do: "Count down to a moment that really starts or ends something, and show days when it is more than a day away.",
      dont: "Show a countdown without days for an event next week, so the hours wrap and mislead.",
    },
  ],
  accessibility: [
    "The title is the page's `h1` by default, and comes first in the document in every layout.",
    "The trail is a navigation landmark named Breadcrumb, and its last step is marked as the current page. Change the name with `breadcrumbLabel`.",
    "Over a cover the text takes light colours on a dark scrim, whatever the page's mode, so it reads on any picture.",
    "Give the cover an empty `alt` when it only decorates, and describe it when it shows something the text does not.",
  ],
  content: [
    "Write the date the way a reader says it, such as 3 March 2026, and pass the machine's form in `dateTime`.",
    "Keep tags to one or two words each, such as the entry's category.",
  ],
  related: [
    { slug: "collection-header", when: "the page lists entries rather than introducing one." },
    { slug: "breadcrumb", when: "a trail stands on its own, outside an entry's heading." },
    { slug: "timer", when: "the count itself is the content." },
  ],
};
