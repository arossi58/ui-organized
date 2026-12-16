import type { ReactNode } from "react";
import { Button, Card, EmptyState } from "@ui-organized/react";
import { ResourcePage } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const cell = {
  padding: "var(--spacing-space-02) var(--spacing-space-03)",
  textAlign: "start",
  borderBlockEnd: "1px solid var(--color-border-primary)",
} as const;

/** A small table of the page's own, as a page would pass to `table`. */
const table = (rows: string[][]): ReactNode => (
  <Card padding="none">
    <table
      className="text-default-body-small"
      style={{ inlineSize: "100%", borderCollapse: "collapse" }}
    >
      <thead>
        <tr>
          <th style={cell}>Project</th>
          <th style={cell}>Owner</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([project, owner]) => (
          <tr key={project}>
            <td style={cell}>{project}</td>
            <td style={cell}>{owner}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </Card>
);

const ROWS = [
  ["Website refresh", "Vinny"],
  ["Spring launch", "Janice"],
];

export const resourcePageExamples: UsageExampleSet = {
  "one-action": {
    layout: "fullscreen",
    Do: () => (
      <ResourcePage
        padding="sm"
        headingLevel={3}
        title="Projects"
        actions={<Button size="sm">New project</Button>}
        search={{ placeholder: "Search projects" }}
        table={table(ROWS)}
      />
    ),
    // Four buttons of one weight: none of them reads as the page's main action.
    Dont: () => (
      <ResourcePage
        padding="sm"
        headingLevel={3}
        title="Projects"
        actions={
          <>
            <Button size="sm">New</Button>
            <Button size="sm">Import</Button>
            <Button size="sm">Export</Button>
            <Button size="sm">Filter</Button>
          </>
        }
        table={table(ROWS)}
      />
    ),
  },

  "empty-state": {
    layout: "fullscreen",
    Do: () => (
      <ResourcePage
        padding="sm"
        headingLevel={3}
        title="Projects"
        state="empty"
        empty={
          <Card padding="md">
            <EmptyState
              title="No projects yet"
              description="Start one and it shows up here."
              actions={<Button size="sm">New project</Button>}
            />
          </Card>
        }
        table={table([])}
      />
    ),
    // Headers over nothing: is it loading, broken or empty?
    Dont: () => <ResourcePage padding="sm" headingLevel={3} title="Projects" table={table([])} />,
  },
};
