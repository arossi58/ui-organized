import { Changelog, type ChangelogRelease } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// A made-up product's releases, so no example dates anything real. In a card
// the rail is narrower than 45rem, so every example is the stacked layout.

const kinds: ChangelogRelease[] = [
  {
    version: "3.2.0",
    date: "12 May 2025",
    dateTime: "2025-05-12",
    changes: [
      { type: "added", text: "Line and bar charts." },
      { type: "fixed", text: "Menus close on Escape." },
      { type: "fixed", text: "Long tab labels wrap." },
    ],
  },
];

const noKinds: ChangelogRelease[] = [
  {
    version: "3.2.0",
    date: "12 May 2025",
    dateTime: "2025-05-12",
    changes: [{ text: "New features." }, { text: "Bug fixes and improvements." }],
  },
];

const dated: ChangelogRelease[] = [
  {
    version: "3.2.0",
    date: "12 May 2025",
    dateTime: "2025-05-12",
    changes: [{ type: "added", text: "Line and bar charts." }],
  },
  {
    version: "3.1.0",
    date: "2 April 2025",
    dateTime: "2025-04-02",
    changes: [{ type: "added", text: "Dark mode." }],
  },
];

const undated: ChangelogRelease[] = dated.map(
  ({ date: _date, dateTime: _dateTime, ...release }) => release,
);

export const changelogExamples: UsageExampleSet = {
  kinds: {
    layout: "fullscreen",
    Do: () => <Changelog padding="sm" headingLevel={3} title="Changelog" releases={kinds} />,
    // Nothing to scan for: a reader after a fix has to read every line.
    Dont: () => <Changelog padding="sm" headingLevel={3} title="Changelog" releases={noKinds} />,
  },

  dated: {
    layout: "fullscreen",
    Do: () => <Changelog padding="sm" headingLevel={3} title="Changelog" releases={dated} />,
    // Last week's release or last year's: there is no telling.
    Dont: () => <Changelog padding="sm" headingLevel={3} title="Changelog" releases={undated} />,
  },
};
