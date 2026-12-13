import type { UsageGuide } from "../types.js";

export const eventsUsage: UsageGuide = {
  slug: "events",
  codeName: "Events",
  summary:
    "A heading over what is coming up: a row for each event beside a block with its day and month, or a card each with a picture. Each has its date, place, tags and a button.",
  useWhen: [
    "Listing upcoming dates a reader can attend, each with where and when.",
    "Promoting a few events with a picture each, as cards.",
  ],
  avoid: [
    {
      text: "Things that already happened, told in order.",
      instead: ["timeline"],
    },
    {
      text: "A calendar a reader picks a day from.",
      instead: ["calendar"],
    },
    {
      text: "A single event that deserves the whole band.",
      instead: ["call-to-action"],
    },
  ],
  guidance: [
    {
      do: "Write `date` in full, with the time when it matters, and pass `dateTime` beside it.",
      dont: "Repeat the day and month alone as the `date`, so a screen reader never hears the year or the hour.",
      example: "date",
    },
    {
      do: "Use `cards` when every event has a picture worth the room.",
      dont: "Mix cards with and without pictures in one row, so the row reads as broken.",
      example: "cards",
    },
    {
      do: "Pass a `noEvents` that says when the next dates are due.",
      dont: "Show a heading over nothing when the calendar is empty.",
      example: "empty",
    },
    {
      do: "Pass the events soonest first, and drop each one once it is over.",
      dont: "Leave past events at the top of the list, so the next one is below them.",
    },
  ],
  accessibility: [
    "The date block is hidden from a screen reader. The whole date is read once, from the `<time>` element that holds `date` and `dateTime`.",
    "Each event is an article in a list, and its title is a heading one level below the section's. Set `headingLevel` to the section title's level.",
    "An event with an `href` is one link named by its title, and a click anywhere on it follows the link. Its action stays a separate button.",
    "Give a picture an empty `alt` unless it shows something the title does not say.",
  ],
  content: [
    "Keep `month` to the short form, such as Mar, so the date block holds it at any size.",
    "Name the action for what it does, such as Register or Join the waitlist.",
    "Use a tag for what a reader filters by eye: the format, the price, or that it is full.",
  ],
  related: [
    { slug: "timeline", when: "telling what happened, in order." },
    { slug: "calendar", when: "letting a reader pick a date." },
    { slug: "card", when: "building an event card of your own, outside a block." },
  ],
};
