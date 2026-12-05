import { Button } from "@ui-organized/react";
import { CallToAction } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

export const callToActionExamples: UsageExampleSet = {
  one: {
    layout: "fullscreen",
    Do: () => (
      <CallToAction
        padding="sm"
        headingLevel={3}
        title="Start building today"
        actions={
          <>
            <Button>Start for free</Button>
            <Button intent="secondary">Talk to us</Button>
          </>
        }
      />
    ),
    // Four buttons of one weight: nothing says which one the page is for.
    Dont: () => (
      <CallToAction
        padding="sm"
        headingLevel={3}
        title="Start building today"
        actions={
          <>
            <Button>Start for free</Button>
            <Button>Talk to us</Button>
            <Button>See a demo</Button>
            <Button>Read the guides</Button>
          </>
        }
      />
    ),
  },

  verb: {
    layout: "fullscreen",
    Do: () => (
      <CallToAction
        padding="sm"
        headingLevel={3}
        title="Questions before you start?"
        actions={<Button>Book a call</Button>}
      />
    ),
    // "Click here" means nothing in a list of the page's links.
    Dont: () => (
      <CallToAction
        padding="sm"
        headingLevel={3}
        title="Questions before you start?"
        actions={<Button>Click here</Button>}
      />
    ),
  },
};
