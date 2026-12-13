import { Timeline, type TimelineItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// A made-up product's history, so no example dates anything real.

const sameDates: TimelineItem[] = [
  { date: "March 2022", dateTime: "2022-03", title: "First release" },
  { date: "October 2022", dateTime: "2022-10", title: "Dark mode" },
  { date: "June 2023", dateTime: "2023-06", title: "A second library" },
];

const mixedDates: TimelineItem[] = [
  { date: "2022", dateTime: "2022", title: "First release" },
  { date: "12 October 2022", dateTime: "2022-10-12", title: "Dark mode" },
  { date: "Summer 2023", title: "A second library" },
];

const short: TimelineItem[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description: "Twelve components and one theme.",
  },
  {
    date: "October 2022",
    dateTime: "2022-10",
    title: "Dark mode",
    description: "Every colour got a second value.",
  },
];

const long: TimelineItem[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description:
      "After a year of building screens one at a time, we pulled the buttons, inputs and menus we kept rebuilding into twelve shared components, wrote down the colours and spacing they used, and shipped them with a single theme.",
  },
  {
    date: "October 2022",
    dateTime: "2022-10",
    title: "Dark mode",
    description:
      "Every colour token got a second value for dark surfaces, every component was checked against both, and the contrast of each pair was measured.",
  },
];

export const timelineExamples: UsageExampleSet = {
  dates: {
    layout: "fullscreen",
    Do: () => <Timeline padding="sm" headingLevel={3} title="Our history" items={sameDates} />,
    // A year, a full date and a season: the gaps between them can't be compared.
    Dont: () => <Timeline padding="sm" headingLevel={3} title="Our history" items={mixedDates} />,
  },

  short: {
    layout: "fullscreen",
    Do: () => <Timeline padding="sm" headingLevel={3} title="Our history" items={short} />,
    // The line is lost under the paragraphs.
    Dont: () => <Timeline padding="sm" headingLevel={3} title="Our history" items={long} />,
  },
};
