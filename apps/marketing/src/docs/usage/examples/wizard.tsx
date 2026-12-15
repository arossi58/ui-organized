import { Input } from "@ui-organized/react";
import { Wizard, type WizardStep } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const labels = { backLabel: "Back", nextLabel: "Continue", completeLabel: "Create workspace" };

const named: WizardStep[] = [
  { id: "account", title: "Your account", content: <Input label="Work email" type="email" /> },
  { id: "workspace", title: "Your workspace", content: <Input label="Workspace name" /> },
  { id: "team", title: "Your team", content: <Input label="Teammate's email" type="email" /> },
];

/** The indicator already counts: a numbered title says it twice and names nothing. */
const numbered: WizardStep[] = named.map((step, index) => ({
  ...step,
  title: `Step ${index + 1}`,
}));

export const wizardExamples: UsageExampleSet = {
  titles: {
    layout: "fullscreen",
    Do: () => <Wizard padding="sm" headingLevel={3} title="Set up" steps={named} {...labels} />,
    Dont: () => (
      <Wizard padding="sm" headingLevel={3} title="Set up" steps={numbered} {...labels} />
    ),
  },

  complete: {
    layout: "fullscreen",
    Do: () => (
      <Wizard
        padding="sm"
        headingLevel={3}
        title="Set up"
        steps={named}
        defaultStep="team"
        {...labels}
      />
    ),
    // The last step, and the button reads as if another one follows.
    Dont: () => (
      <Wizard
        padding="sm"
        headingLevel={3}
        title="Set up"
        steps={named}
        defaultStep="team"
        {...labels}
        completeLabel="Continue"
      />
    ),
  },
};
