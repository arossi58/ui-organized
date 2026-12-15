import type { UsageGuide } from "../types.js";

export const bannerUsage: UsageGuide = {
  slug: "banner",
  codeName: "Banner",
  summary:
    "A short announcement for everyone on the page: a strip across the top, a raised strip floating over the page, or a card between sections. A message with an optional link, a countdown and a button that dismisses it.",
  useWhen: [
    "News that applies to every visitor for a while, such as a new release or an event.",
    "An offer or a deadline, with a countdown to the moment it ends.",
    "A note the reader can read once and dismiss.",
  ],
  avoid: [
    {
      text: "A message about one part of the page, such as a form that needs fixing.",
      instead: ["alert"],
    },
    {
      text: "Brief feedback on something the reader just did.",
      instead: ["toast"],
    },
    {
      text: "A whole section asking the reader to act, with room for a heading and buttons.",
      instead: ["call-to-action"],
    },
    {
      text: "A decision the reader has to make before going on.",
      instead: ["alert-dialog"],
    },
  ],
  guidance: [
    {
      do: "Keep the message to one sentence, with one link if the reader needs more.",
      dont: "Put a paragraph and several links in a strip meant to be read at a glance.",
      example: "one-sentence",
    },
    {
      do: "Show a countdown only when the moment it reaches really ends something.",
      dont: "Count down to a deadline that never comes, just to make the reader hurry.",
    },
    {
      do: "Let the reader dismiss an announcement they have read, and remember that they did.",
      dont: "Bring a dismissed banner back on every page, so dismissing it does nothing.",
    },
    {
      do: "Show one banner at a time.",
      dont: "Stack several strips above the header, so the page starts halfway down the screen.",
      example: "one-at-a-time",
    },
  ],
  accessibility: [
    "The banner is a region named Announcement, so a screen reader can find it and skip it. Change the name with `regionLabel`, or pass `aria-label`.",
    "The dismiss button is named Dismiss. Change the words with `dismissLabel`.",
    "The countdown starts once the page has loaded, so it never shows a time that is then corrected, and the message can change when it ends.",
    "A floating banner positions nothing itself. Keep it clear of the content it floats over, and of other floating controls.",
  ],
  content: [
    "Lead with what is new or what is ending, such as Charts now ship in every library.",
    "Name the link for where it goes, such as See what's new, rather than Click here.",
  ],
  related: [
    { slug: "alert", when: "the message is about one part of the page." },
    { slug: "timer", when: "the count itself is the content, outside an announcement." },
  ],
};
