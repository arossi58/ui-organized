import { StatusPage } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const staged = { padding: "sm", headingLevel: 3 } as const;

export const statusPageExamples: UsageExampleSet = {
  "plain-title": {
    layout: "fullscreen",
    Do: () => (
      <StatusPage
        {...staged}
        code="404"
        title="Page not found"
        description="The page has moved, or never existed."
        actions={[{ label: "Back to home", href: "#home" }]}
      />
    ),
    // A code and an internal name: nothing a reader would say out loud.
    Dont: () => (
      <StatusPage
        {...staged}
        title="Error 404"
        description="ROUTE_NOT_MATCHED"
        actions={[{ label: "Back to home", href: "#home" }]}
      />
    ),
  },

  "way-out": {
    layout: "fullscreen",
    Do: () => (
      <StatusPage
        {...staged}
        status="error"
        title="Something went wrong"
        description="Nothing you entered was lost."
        actions={[
          { label: "Try again", href: "#retry" },
          { label: "Back to home", href: "#home" },
        ]}
      />
    ),
    // A dead end: the reader can only reach for the browser's back button.
    Dont: () => (
      <StatusPage
        {...staged}
        status="error"
        title="Something went wrong"
        description="Nothing you entered was lost."
      />
    ),
  },
};
