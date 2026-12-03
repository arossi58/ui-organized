import { Button } from "@ui-organized/react";
import { Hero } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1, so each example's title is an h2.

export const heroExamples: UsageExampleSet = {
  title: {
    layout: "fullscreen",
    Do: () => (
      <Hero
        padding="sm"
        headingLevel={2}
        title="Every total in one place"
        description="Live numbers, with nothing to refresh."
        actions={<Button>Start free</Button>}
      />
    ),
    // A sentence of detail in the title: it wraps into a wall of display type.
    Dont: () => (
      <Hero
        padding="sm"
        headingLevel={2}
        title="Every total, report and export you need, in one place that updates itself as things change"
        actions={<Button>Start free</Button>}
      />
    ),
  },

  actions: {
    layout: "fullscreen",
    Do: () => (
      <Hero
        padding="sm"
        headingLevel={2}
        title="Every total in one place"
        actions={
          <>
            <Button>Start free</Button>
            <Button intent="secondary">See a demo</Button>
          </>
        }
      />
    ),
    // Three buttons of equal weight: nothing says which one to press.
    Dont: () => (
      <Hero
        padding="sm"
        headingLevel={2}
        title="Every total in one place"
        actions={
          <>
            <Button>Start free</Button>
            <Button>See a demo</Button>
            <Button>Contact us</Button>
          </>
        }
      />
    ),
  },
};
