import { ActivityFeed, type ActivityFeedItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each feed's title is an h3.
// The wrapper is the page's own padding around one feed.

const page = { padding: 16 };
const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };

const today: ActivityFeedItem[] = [
  { id: "1", actor: vinny, text: "Vinny Rossi closed task 42", date: "10 minutes ago" },
  { id: "2", actor: bobby, text: "Bobby Baccalieri renamed the spring plan", date: "2 hours ago" },
];

export const activityFeedExamples: UsageExampleSet = {
  sentences: {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <ActivityFeed title="Activity" headingLevel={3} items={today} />
      </div>
    ),
    // Event names with no one doing them and nothing they were done to.
    Dont: () => (
      <div style={page}>
        <ActivityFeed
          title="Activity"
          headingLevel={3}
          items={[
            { id: "1", text: "task.closed", date: "10 minutes ago" },
            { id: "2", text: "plan.updated", date: "2 hours ago" },
          ]}
        />
      </div>
    ),
  },

  "group-by-day": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <ActivityFeed
          title="Activity"
          headingLevel={3}
          groups={[
            { title: "Today", items: [{ ...today[0]!, date: "09:40" }] },
            { title: "Yesterday", items: [{ ...today[1]!, date: "16:12" }] },
          ]}
        />
      </div>
    ),
    // The full date on every row, so the times can't be scanned.
    Dont: () => (
      <div style={page}>
        <ActivityFeed
          title="Activity"
          headingLevel={3}
          items={[
            { ...today[0]!, date: "Friday 13 December 2026, 09:40" },
            { ...today[1]!, date: "Thursday 12 December 2026, 16:12" },
          ]}
        />
      </div>
    ),
  },
};
