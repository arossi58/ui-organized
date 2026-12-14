import type { UsageGuide } from "../types.js";

export const activityFeedUsage: UsageGuide = {
  slug: "activity-feed",
  codeName: "ActivityFeed",
  summary:
    "A list of things that happened, newest first, each a sentence with who did it, when, and a link to what it was about. Group it by day, mark what is unread, or set it along a line as a history.",
  useWhen: [
    "A dashboard or a project page shows what people did recently.",
    "A notifications panel lists what is new, with a way to mark it all read.",
    "One record's history, step by step, such as an order from placed to delivered.",
  ],
  avoid: [
    {
      text: "A dated story of milestones on a marketing page.",
      instead: ["timeline"],
    },
    {
      text: "A message that needs an answer now, such as a failed save.",
      instead: ["toast"],
    },
    {
      text: "Records the reader sorts, filters or compares.",
      instead: ["data-table"],
    },
  ],
  guidance: [
    {
      do: "Write each item as a sentence that starts with who did it and names what changed.",
      dont: "List bare event names, so the reader can't tell who did what to which thing.",
      example: "sentences",
    },
    {
      do: "Group items under a heading for each day once there are more than a handful.",
      dont: "Repeat a full date on every row, so the times can't be scanned.",
      example: "group-by-day",
    },
    {
      do: "Give `unreadCount` when the page knows it, and show `onMarkAllRead` only while something is unread.",
      dont: "Mark items unread that the reader can never clear.",
    },
    {
      do: "Pass `empty` with a sentence saying what will show up here.",
      dont: "Leave a blank card where the list would be.",
    },
  ],
  accessibility: [
    "The feed is a section named by its title, and each day is a section named by its heading.",
    "Unread is never a dot alone: each unread item carries a hidden word, and the count beside the title says what its number means. Translate them with `unreadLabel` and `unreadCountLabel`.",
    "An item's sentence is its link or button, stretched over the row, so the row is one stop for the keyboard and its name is the sentence alone.",
    "When mark all read leaves with focus on it, focus moves to the first item. While loading, the list is marked busy.",
  ],
  content: [
    "Give times relative to now for the last day, such as 10 minutes ago, and dates for anything older. Pass `dateTime` so the exact time is machine-readable.",
    "Keep `detail` to one quoted line of what was said or changed.",
  ],
  related: [
    { slug: "timeline", when: "the dates tell a story on a page about you, not a log of events." },
    { slug: "comment-thread", when: "the reader answers what was said." },
    { slug: "dashboard-panel", when: "the feed is one card in a grid of them." },
  ],
};
