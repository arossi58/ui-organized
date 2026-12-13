import type { ReactNode } from "react";
import { Button } from "@ui-organized/react";
import { PageLoader } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// Each example is a small view: a heading, a button and a list that is loading.

function View({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gap: "var(--spacing-space-04)",
        padding: "var(--spacing-space-05)",
      }}
    >
      {children}
    </div>
  );
}

function Heading() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <h3 className="text-strong-heading-small" style={{ margin: 0 }}>
        Posts
      </h3>
      <Button intent="secondary" size="sm">
        New post
      </Button>
    </div>
  );
}

function Posts() {
  return (
    <div style={{ display: "grid", gap: "var(--spacing-space-02)" }}>
      {["Dark mode, a year on", "How the tokens are named", "Four libraries, one core"].map(
        (title) => (
          <p key={title} className="text-default-body-medium" style={{ margin: 0 }}>
            {title}
          </p>
        ),
      )}
    </div>
  );
}

export const pageLoaderExamples: UsageExampleSet = {
  region: {
    layout: "fullscreen",
    Do: () => (
      <View>
        <Heading />
        <PageLoader label="Loading posts">
          <Posts />
        </PageLoader>
      </View>
    ),
    // The heading and its button dim too, though nothing about them is loading.
    Dont: () => (
      <PageLoader label="Loading posts">
        <View>
          <Heading />
          <Posts />
        </View>
      </PageLoader>
    ),
  },

  label: {
    layout: "fullscreen",
    Do: () => <PageLoader label="Loading posts" showLabel />,
    // A sentence where two words would do.
    Dont: () => (
      <PageLoader
        label="Please bear with us while we fetch everything you need. It won't be long."
        showLabel
      />
    ),
  },
};
