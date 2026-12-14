import { OnboardingChecklist, type OnboardingChecklistTask } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each checklist's title is
// an h3 (the default). The wrapper is the page's own padding around it.

const page = { padding: 16 };

const steps: OnboardingChecklistTask[] = [
  { id: "photo", title: "Add your photo", completed: true },
  {
    id: "invite",
    title: "Invite your team",
    description: "Work goes faster together.",
    actionLabel: "Invite people",
  },
  { id: "project", title: "Create a project", actionLabel: "New project" },
];

const shared = {
  title: "Get started",
  progressLabel: "{completed} of {total} done",
  collapsible: false,
} as const;

export const onboardingChecklistExamples: UsageExampleSet = {
  "few-steps": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <OnboardingChecklist {...shared} tasks={steps} />
      </div>
    ),
    // Every feature as a step: the bar barely moves and the list never ends.
    Dont: () => (
      <div style={page}>
        <OnboardingChecklist
          {...shared}
          expandFirstIncomplete={false}
          tasks={[
            "Add your photo",
            "Invite your team",
            "Create a project",
            "Set a theme",
            "Try search",
            "Add a tag",
            "Pin a file",
            "Turn on alerts",
            "Export a file",
            "Read the help",
          ].map((title, index) => ({ id: String(index), title, completed: index === 0 }))}
        />
      </div>
    ),
  },

  "verb-titles": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <OnboardingChecklist {...shared} tasks={steps} />
      </div>
    ),
    // Feature names, and nothing to press: the reader has to find each place.
    Dont: () => (
      <div style={page}>
        <OnboardingChecklist
          {...shared}
          tasks={[
            { id: "photo", title: "Profile", completed: true },
            { id: "invite", title: "Members", description: "Work goes faster together." },
            { id: "project", title: "Projects" },
          ]}
        />
      </div>
    ),
  },
};
