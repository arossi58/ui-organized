import { EmptyState } from "@ui-organized/react";
import { DashboardPanel, type DashboardPanelProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each panel's title is an h3
// (the default). The wrapper is the page's own padding around one panel.

const page = { padding: 16 };

/** A drawn chart, so the examples need no chart package. */
function Bars() {
  return (
    <div
      role="img"
      aria-label="Revenue by day"
      style={{ display: "flex", alignItems: "flex-end", gap: 6, blockSize: 96 }}
    >
      {[40, 62, 55, 78, 70, 92, 84].map((value, index) => (
        <span
          key={index}
          style={{
            flex: 1,
            blockSize: `${value}%`,
            borderRadius: "var(--border-radius-02) var(--border-radius-02) 0 0",
            backgroundColor: "var(--color-interactive-primary-default)",
          }}
        />
      ))}
    </div>
  );
}

const revenue: DashboardPanelProps["stats"] = [
  { label: "This week", value: "$48,200", change: "+12%", trend: "up" },
];

export const dashboardPanelExamples: UsageExampleSet = {
  "plain-title": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <DashboardPanel title="Revenue" description="Compared with last week." stats={revenue}>
          <Bars />
        </DashboardPanel>
      </div>
    ),
    // A placeholder title, and a change measured against nothing the reader is told.
    Dont: () => (
      <div style={page}>
        <DashboardPanel title="Chart 1" stats={[{ ...revenue[0]!, label: "Value" }]}>
          <Bars />
        </DashboardPanel>
      </div>
    ),
  },

  "say-empty": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <DashboardPanel
          title="Revenue"
          state="empty"
          empty={
            <EmptyState
              size="sm"
              headingLevel={4}
              title="No sales this week"
              description="Try a longer period."
            />
          }
        />
      </div>
    ),
    // Ready, with nothing in it: it reads as a chart that failed to draw.
    Dont: () => (
      <div style={page}>
        <DashboardPanel title="Revenue">
          <div style={{ blockSize: 96 }} />
        </DashboardPanel>
      </div>
    ),
  },
};
