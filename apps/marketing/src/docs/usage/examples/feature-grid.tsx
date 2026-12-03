import { FeatureGrid } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

export const featureGridExamples: UsageExampleSet = {
  length: {
    layout: "fullscreen",
    Do: () => (
      <FeatureGrid
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[
          { title: "Live totals", description: "Updated as they change.", icon: "refresh-cw" },
          { title: "Exports", description: "A file every morning.", icon: "download" },
        ]}
      />
    ),
    // A paragraph per feature: the eye has nothing to skim.
    Dont: () => (
      <FeatureGrid
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[
          {
            title: "Live totals",
            description:
              "Every total updates as it changes, so you never have to refresh a page or wait for a nightly job to see where things stand today.",
            icon: "refresh-cw",
          },
          {
            title: "Exports",
            description:
              "Choose the columns, the format and the time, and a file arrives every morning in your inbox or in the storage bucket you name.",
            icon: "download",
          },
        ]}
      />
    ),
  },

  icons: {
    layout: "fullscreen",
    Do: () => (
      <FeatureGrid
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[
          { title: "Live totals", description: "Updated as they change.", icon: "refresh-cw" },
          { title: "Exports", description: "A file every morning.", icon: "download" },
        ]}
      />
    ),
    // One icon, one not: the set looks unfinished.
    Dont: () => (
      <FeatureGrid
        padding="sm"
        headingLevel={3}
        title="Features"
        items={[
          { title: "Live totals", description: "Updated as they change.", icon: "refresh-cw" },
          { title: "Exports", description: "A file every morning." },
        ]}
      />
    ),
  },
};
