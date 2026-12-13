import { FeatureTabs, type FeatureTabsItem } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

/** A drawn screen: no image file, and the same everywhere. */
const SCREEN =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320"><rect width="640" height="320" rx="16" fill="#eceef1"/><rect x="32" y="32" width="200" height="20" rx="6" fill="#c6cbd3"/><polyline points="48,270 170,200 290,220 410,130 520,150 592,80" fill="none" stroke="#8a93a1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );

const picture = <img src={SCREEN} alt="" width={640} height={320} />;

const item = (label: string, title: string): FeatureTabsItem => ({
  label,
  title,
  description: "Totals by day, week or month.",
  media: picture,
});

export const featureTabsExamples: UsageExampleSet = {
  labels: {
    layout: "fullscreen",
    Do: () => (
      <FeatureTabs
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[
          item("Reports", "Numbers you can act on"),
          item("Tasks", "One list for the team"),
          item("Files", "Every file in its place"),
        ]}
      />
    ),
    // A phrase per tab: the row scrolls, and the last tabs are out of sight.
    Dont: () => (
      <FeatureTabs
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[
          item("See every report", "Numbers you can act on"),
          item("Manage your tasks", "One list for the team"),
          item("Find any file", "Every file in its place"),
        ]}
      />
    ),
  },

  title: {
    layout: "fullscreen",
    Do: () => (
      <FeatureTabs
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[item("Reports", "Numbers you can act on"), item("Tasks", "One list for the team")]}
      />
    ),
    // The panel's heading repeats its tab, so it tells the reader nothing.
    Dont: () => (
      <FeatureTabs
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[item("Reports", "Reports"), item("Tasks", "Tasks")]}
      />
    ),
  },
};
