import type { UsageGuide } from "../types.js";

export const markerUsage: UsageGuide = {
  slug: "marker",
  codeName: "Marker",
  summary:
    "A line in a conversation that isn't a message: a date that splits the log, an event such as a status change, or a state such as someone typing, which can shimmer while it lasts.",
  useWhen: [
    "A long chat log is split by day, under Today and Yesterday.",
    "A support thread records who changed the ticket's status between the messages.",
    "The other party is typing, or an assistant is working on a reply.",
  ],
  avoid: [
    {
      text: "For a notice about the page rather than the conversation, which an alert carries.",
      instead: ["alert"],
    },
    {
      text: "To split sections of a page that isn't a conversation, which a labelled divider does.",
      instead: ["divider"],
    },
  ],
  guidance: [
    {
      do: "Split a long log by day with a `separator` marker above each day's first message.",
      dont: "Repeat the full date in every message's header, which crowds the log.",
      example: "dates",
    },
    {
      do: "Write an event as a centred marker, so it reads apart from what people said.",
      dont: "Put an event in a bubble, where it reads as something someone said.",
      example: "events",
    },
    {
      do: "Show the other party's state on their side with `pending`, and remove it when it ends.",
      dont: "Leave a pending marker in the log after the reply arrives, so the conversation looks stuck.",
      example: "typing",
    },
  ],
  accessibility: [
    'Leave `live` off inside a `role="log"`, which already announces what is added, and set it outside one on a marker whose text changes.',
    "Make the text say everything, since the icon is decorative and a screen reader skips it.",
    "Let the words carry a pending state, such as Jordan is typing, since the shimmer stops with reduced motion.",
  ],
  content: [
    "Write an event as who did what, such as Riley set the status to Pending.",
    "Name a day the way the reader would say it: Today, Yesterday, then the weekday and date.",
    "Keep a marker to one short line.",
  ],
  related: [
    { slug: "message", when: "the turns the markers sit between." },
    { slug: "divider", when: "splitting content that isn't a conversation." },
    { slug: "spinner", when: "a wait that isn't part of a conversation." },
  ],
};
