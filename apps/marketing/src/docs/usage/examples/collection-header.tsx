import { Card } from "@ui-organized/react";
import { CollectionHeader } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

/** A small entry card, as a page would pass to `featured`. */
const entry = (title: string) => (
  <Card padding="md">
    <p className="text-strong-body-large" style={{ margin: 0 }}>
      {title}
    </p>
    <p
      className="text-default-body-medium"
      style={{ margin: 0, color: "var(--color-content-secondary)" }}
    >
      A short line on what the entry covers.
    </p>
  </Card>
);

export const collectionHeaderExamples: UsageExampleSet = {
  categories: {
    layout: "fullscreen",
    Do: () => (
      <CollectionHeader
        padding="sm"
        headingLevel={3}
        title="Notes"
        categories={[
          { id: "news", label: "News" },
          { id: "guides", label: "Guides" },
        ]}
        allLabel="All"
      />
    ),
    // Eight tabs in a narrow column: most of them start out of sight.
    Dont: () => (
      <CollectionHeader
        padding="sm"
        headingLevel={3}
        title="Notes"
        categories={[
          { id: "news", label: "Announcements" },
          { id: "guides", label: "Guides" },
          { id: "notes", label: "Field notes" },
          { id: "releases", label: "Releases" },
          { id: "talks", label: "Talks" },
          { id: "interviews", label: "Interviews" },
          { id: "culture", label: "Culture" },
          { id: "other", label: "Everything else" },
        ]}
        allLabel="All"
      />
    ),
  },

  featured: {
    layout: "fullscreen",
    Do: () => (
      <CollectionHeader
        padding="sm"
        headingLevel={3}
        title="Notes"
        featured={entry("Charts in every library")}
        search={{ placeholder: "Search notes" }}
      />
    ),
    // Three featured entries push the search, and the list, a screen down.
    Dont: () => (
      <CollectionHeader
        padding="sm"
        headingLevel={3}
        title="Notes"
        featured={
          <div style={{ display: "grid", gap: "var(--spacing-space-03)" }}>
            {entry("Charts in every library")}
            {entry("Tokens that survive a rebrand")}
            {entry("A year of parity tests")}
          </div>
        }
        search={{ placeholder: "Search notes" }}
      />
    ),
  },
};
