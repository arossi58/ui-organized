import { EmptyState } from "@ui-organized/react";
import { Careers, type CareersJob } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const departments = [
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
];

/** More departments than a row of tabs holds at this width. */
const many = [
  ...departments,
  { id: "support", label: "Support" },
  { id: "operations", label: "Operations" },
  { id: "research", label: "Research" },
];

const jobs: CareersJob[] = [
  {
    title: "Product designer",
    href: "#product-designer",
    department: "design",
    location: "Lisbon",
    type: "Full-time",
  },
  {
    title: "Platform engineer",
    href: "#platform-engineer",
    department: "engineering",
    location: "Remote",
    type: "Contract",
  },
];

export const careersExamples: UsageExampleSet = {
  filter: {
    layout: "fullscreen",
    containOverlays: true,
    Do: () => (
      <Careers
        padding="sm"
        headingLevel={3}
        title="Open roles"
        filter="select"
        jobs={jobs}
        departments={many}
        allLabel="All departments"
        noJobs="Nothing open here right now."
      />
    ),
    // Five tabs in a narrow row: the last ones are out of sight.
    Dont: () => (
      <Careers
        padding="sm"
        headingLevel={3}
        title="Open roles"
        jobs={jobs}
        departments={many}
        allLabel="All"
        noJobs="Nothing open here right now."
      />
    ),
  },

  empty: {
    layout: "fullscreen",
    Do: () => (
      <Careers
        padding="sm"
        headingLevel={3}
        title="Open roles"
        jobs={[]}
        departments={departments}
        allLabel="All"
        noJobs={
          <EmptyState
            size="sm"
            headingLevel={4}
            icon="search"
            title="Nothing open right now"
            description="New roles go up on the first Monday of each month."
          />
        }
      />
    ),
    // Nothing under the heading: the reader can't tell an empty list from a fault.
    Dont: () => (
      <Careers
        padding="sm"
        headingLevel={3}
        title="Open roles"
        jobs={[]}
        departments={departments}
        allLabel="All"
        noJobs={null}
      />
    ),
  },

  facts: {
    layout: "fullscreen",
    Do: () => (
      <Careers
        padding="sm"
        headingLevel={3}
        title="Open roles"
        filter="none"
        jobs={jobs}
        departments={departments}
        noJobs="Nothing open right now."
      />
    ),
    // Titles alone: where and how is one click away, for every role.
    Dont: () => (
      <Careers
        padding="sm"
        headingLevel={3}
        title="Open roles"
        filter="none"
        jobs={jobs.map(({ location: _location, type: _type, ...job }) => job)}
        departments={departments}
        noJobs="Nothing open right now."
      />
    ),
  },
};
