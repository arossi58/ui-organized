import type { UsageGuide } from "../types.js";

export const statusPageUsage: UsageGuide = {
  slug: "status-page",
  codeName: "StatusPage",
  summary:
    "A whole page for one outcome: a page that wasn't found, something that failed, something that worked, or planned maintenance. An icon, an optional code such as 404, a title, a sentence and the ways out.",
  useWhen: [
    "An address matches no page, and the reader needs a way back.",
    "A page can't load at all, and the reader should know what to try.",
    "A flow has finished, and its result deserves a page of its own.",
    "The site is down on purpose for a while.",
  ],
  avoid: [
    {
      text: "A list, table or panel with nothing in it, inside a page that otherwise works.",
      instead: ["empty-state"],
    },
    {
      text: "A problem with one part of the page, such as a form that needs fixing.",
      instead: ["alert"],
    },
    {
      text: "Brief feedback on something the reader just did, while they stay where they are.",
      instead: ["toast"],
    },
    {
      text: "A page's opening section, which sells rather than reports.",
      instead: ["hero"],
    },
  ],
  guidance: [
    {
      do: "Say what happened in the title, in words the reader would use.",
      dont: "Lead with a code or an internal name and leave the reader to look it up.",
      example: "plain-title",
    },
    {
      do: "Offer one clear way out first, and at most one or two more beside it.",
      dont: "Leave the reader on a dead end, or give five buttons of the same weight.",
      example: "way-out",
    },
    {
      do: "Match the status to what happened, so the icon, colour and announcement agree with the words.",
      dont: "Use the error status for a page that simply wasn't found, or success for something still pending.",
    },
    {
      do: "On an error, say whether anything was lost and give an id the reader can quote to support.",
      dont: "Print a stack trace or a raw server message on the page.",
    },
  ],
  accessibility: [
    "The title is an `h1` by default, since this block is usually the whole page. Lower `headingLevel` when the page already has one.",
    "An `error` is announced as an alert and a `success` as a status. The other two are ordinary sections named by their title.",
    "The code is decoration and hidden from a screen reader, so the title has to carry the meaning on its own.",
    "Set the document's title and the response's status code yourself: the block renders a page, it doesn't answer the request.",
  ],
  content: [
    "Write the title as a plain statement, such as Page not found or Your order is placed.",
    "Use the description for what the reader can do next, not for an apology.",
    "Name each action for where it goes, such as Back to home.",
  ],
  related: [
    { slug: "empty-state", when: "the space is one part of a working page." },
    { slug: "alert", when: "the message sits beside the content it is about." },
    {
      slug: "call-to-action",
      when: "the page asks the reader to do something, rather than reporting.",
    },
  ],
};
