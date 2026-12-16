import { Team, type TeamMember } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.
// Made-up people, shown by their initials, so no example introduces a real team.

const even: TeamMember[] = [
  {
    name: "Vinny Rossi",
    role: "Design lead",
    bio: "Draws the system before anyone builds it.",
  },
  {
    name: "Silvio Dante",
    role: "Engineer",
    bio: "Keeps the four libraries in step.",
  },
];

const uneven: TeamMember[] = [
  {
    name: "Vinny Rossi",
    role: "Design lead",
    bio: "Draws the system before anyone builds it, then redraws it after the first week of real use, then writes down why.",
  },
  { name: "Silvio Dante", role: "Engineer" },
];

const jobs: TeamMember[] = [
  { name: "Vinny Rossi", role: "Design lead" },
  { name: "Silvio Dante", role: "Engineer" },
];

const taglines: TeamMember[] = [
  { name: "Vinny Rossi", role: "Pixel wrangler" },
  { name: "Silvio Dante", role: "Chief of chaos" },
];

export const teamExamples: UsageExampleSet = {
  same: {
    layout: "fullscreen",
    Do: () => (
      <Team
        variant="cards"
        align="start"
        padding="sm"
        headingLevel={3}
        title="Team"
        members={even}
      />
    ),
    // One long bio and one missing: the cards no longer read as a set.
    Dont: () => (
      <Team
        variant="cards"
        align="start"
        padding="sm"
        headingLevel={3}
        title="Team"
        members={uneven}
      />
    ),
  },

  role: {
    layout: "fullscreen",
    Do: () => <Team padding="sm" headingLevel={3} title="Team" members={jobs} />,
    // A joke in place of a job: the reader learns nothing about who does what.
    Dont: () => <Team padding="sm" headingLevel={3} title="Team" members={taglines} />,
  },
};
