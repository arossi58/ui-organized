import type { UsageGuide } from "../types.js";

export const messageScrollerUsage: UsageGuide = {
  slug: "message-scroller",
  codeName: "MessageScroller",
  summary:
    "A chat log that keeps to the newest message while the reader is there, lets go when they scroll up to read, and offers a button back to the newest message.",
  useWhen: [
    "A support chat or an assistant adds each message below the ones already read.",
    "A reply streams in and the reader should watch it arrive.",
    "A long conversation opens at its newest message, with the history above it.",
  ],
  avoid: [
    {
      text: "For a list or a feed that isn't a conversation, which a scroll area holds.",
      instead: ["scroll-area"],
    },
    {
      text: "For records read from the top and sorted by the reader, which a table shows.",
      instead: ["data-table"],
    },
  ],
  guidance: [
    {
      do: "Give the scroller a height, so the log scrolls inside it and the composer below stays in view.",
      dont: "Let it grow with its messages, so the page scrolls and the composer drops out of view.",
      example: "height",
    },
    {
      do: "Open a live conversation at its newest message, the default, so the reader sees what just happened.",
      dont: "Open a live chat at its oldest message, so the reader scrolls to find the reply they're waiting for.",
      example: "position",
    },
  ],
  accessibility: [
    "Give it a `label` that names the conversation, since the region is a tab stop a screen reader announces.",
    "Set `streaming` while a reply arrives, so the log is busy and a screen reader reads the reply once it's whole.",
    "Leave `live` off the Markers inside, since the log already announces each message added to it.",
    "The jump button returns focus to the log, so a keyboard reader stays in the conversation.",
  ],
  content: [
    "Name the region after the conversation, such as Conversation with Jordan.",
    "Keep the jump label short, such as Jump to latest or New messages.",
  ],
  related: [
    { slug: "message", when: "the turns inside the log." },
    { slug: "marker", when: "dates and events between the messages." },
    { slug: "scroll-area", when: "scrolling content that isn't a conversation." },
  ],
};
