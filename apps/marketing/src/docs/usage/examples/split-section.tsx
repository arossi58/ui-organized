import { Button } from "@ui-organized/react";
import { SplitSection } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

/** A plain panel standing in for the screenshot, so the pair is about the text. */
const Media = () => (
  <div
    role="img"
    aria-label="A screenshot of the feature"
    style={{
      aspectRatio: "4 / 3",
      borderRadius: 12,
      background: "var(--color-surface-secondary)",
      border: "1px solid var(--color-border-primary)",
    }}
  />
);

export const splitSectionExamples: UsageExampleSet = {
  actions: {
    layout: "fullscreen",
    Do: () => (
      <SplitSection
        padding="sm"
        title="Reports in one place"
        description="Every total, updated as it changes."
        actions={
          <>
            <Button>Start free</Button>
            <Button intent="secondary">See a demo</Button>
          </>
        }
        media={<Media />}
      />
    ),
    // Three buttons of equal weight: nothing says which one to press.
    Dont: () => (
      <SplitSection
        padding="sm"
        title="Reports in one place"
        description="Every total, updated as it changes."
        actions={
          <>
            <Button>Start free</Button>
            <Button>See a demo</Button>
            <Button>Contact us</Button>
          </>
        }
        media={<Media />}
      />
    ),
  },

  length: {
    layout: "fullscreen",
    Do: () => (
      <SplitSection
        padding="sm"
        title="Reports in one place"
        description="Every total, updated as it changes."
        media={<Media />}
      >
        <ul className="text-default-body-medium" style={{ margin: 0, paddingInlineStart: 20 }}>
          <li>Live totals</li>
          <li>Scheduled exports</li>
          <li>Alerts on failures</li>
        </ul>
      </SplitSection>
    ),
    // Paragraphs under the heading: the media is a long way from the point.
    Dont: () => (
      <SplitSection padding="sm" title="Reports in one place" media={<Media />}>
        <p className="text-default-body-medium" style={{ margin: 0 }}>
          Reports collect every total in one place and update them as they change, so you never have
          to refresh a page or wait for a nightly job to see where things stand.
        </p>
        <p className="text-default-body-medium" style={{ margin: "12px 0 0" }}>
          You can schedule exports to arrive every morning, set alerts for the numbers you care
          about, and share a read-only view with anyone who needs it.
        </p>
      </SplitSection>
    ),
  },
};
