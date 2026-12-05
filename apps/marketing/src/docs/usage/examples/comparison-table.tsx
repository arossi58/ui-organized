import {
  ComparisonTable,
  type ComparisonGroup,
  type ComparisonPlan,
} from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const plans: ComparisonPlan[] = [
  { id: "starter", name: "Starter" },
  { id: "team", name: "Team", highlighted: true },
];

const marked: ComparisonGroup[] = [
  {
    id: "all",
    features: [
      { id: "comments", label: "Comments", values: { starter: true, team: true } },
      { id: "libraries", label: "Shared libraries", values: { starter: false, team: true } },
      { id: "history", label: "Version history", values: { starter: "7 days", team: "90 days" } },
    ],
  },
];

const spelled: ComparisonGroup[] = [
  {
    id: "all",
    features: [
      { id: "comments", label: "Comments", values: { starter: "Yes", team: "Yes" } },
      { id: "libraries", label: "Shared libraries", values: { starter: "No", team: "Yes" } },
      { id: "history", label: "Version history", values: { starter: "7 days", team: "90 days" } },
    ],
  },
];

const grouped: ComparisonGroup[] = [
  {
    id: "work",
    title: "Work",
    features: [
      { id: "projects", label: "Projects", values: { starter: "3", team: "Unlimited" } },
      { id: "history", label: "Version history", values: { starter: "7 days", team: "90 days" } },
    ],
  },
  {
    id: "people",
    title: "People",
    features: [
      { id: "comments", label: "Comments", values: { starter: true, team: true } },
      { id: "guests", label: "Guest seats", values: { starter: false, team: "5" } },
    ],
  },
];

// The same features in one run, with no names to find them by.
const ungrouped: ComparisonGroup[] = [
  {
    id: "all",
    features: grouped.flatMap((group) => group.features),
  },
];

export const comparisonTableExamples: UsageExampleSet = {
  marks: {
    layout: "fullscreen",
    Do: () => (
      <ComparisonTable
        padding="sm"
        headingLevel={3}
        title="Compare plans"
        plans={plans}
        groups={marked}
      />
    ),
    // Every cell says something, so the one that differs doesn't stand out.
    Dont: () => (
      <ComparisonTable
        padding="sm"
        headingLevel={3}
        title="Compare plans"
        plans={plans}
        groups={spelled}
      />
    ),
  },

  groups: {
    layout: "fullscreen",
    Do: () => (
      <ComparisonTable
        padding="sm"
        headingLevel={3}
        title="Compare plans"
        plans={plans}
        groups={grouped}
      />
    ),
    Dont: () => (
      <ComparisonTable
        padding="sm"
        headingLevel={3}
        title="Compare plans"
        plans={plans}
        groups={ungrouped}
      />
    ),
  },
};
