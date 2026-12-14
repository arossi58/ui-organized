import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { Changelog, Prose, type ChangelogRelease } from "@ui-organized/react-blocks";

/** A made-up product's releases, so the stories date nothing real. */
const releases: ChangelogRelease[] = [
  {
    version: "3.2.0",
    date: "12 May 2025",
    dateTime: "2025-05-12",
    badge: "Latest",
    title: "Charts in every library",
    summary: "Line, bar and area charts, drawn from the same tokens as everything else.",
    changes: [
      { type: "added", text: "Line, bar and area charts.", href: "#pull-412" },
      { type: "added", text: "A palette of fourteen colours for a chart's series." },
      { type: "changed", text: "Tooltips open after 300ms, down from 700." },
      { type: "fixed", text: "A menu inside a dialog closes on Escape.", href: "#pull-409" },
      { type: "fixed", text: "The date picker keeps its month when the field is cleared." },
    ],
  },
  {
    version: "3.1.2",
    date: "28 April 2025",
    dateTime: "2025-04-28",
    changes: [
      { type: "fixed", text: "A long tab label wraps rather than pushing the row wider." },
      { type: "security", text: "Links opened in a new tab no longer share the window." },
    ],
  },
  {
    version: "3.1.0",
    date: "2 April 2025",
    dateTime: "2025-04-02",
    title: "Dark mode",
    summary: "Every colour has a second value, and every component takes it.",
    changes: [
      { type: "added", text: "A dark value for every colour token." },
      { type: "changed", text: "Borders are a step darker on the secondary surface." },
      { type: "removed", text: "The old shadow tokens, replaced in 3.0." },
    ],
  },
  {
    version: "3.0.0",
    date: "3 March 2025",
    dateTime: "2025-03-03",
    badge: "Breaking",
    title: "A new core",
    summary: "The same components, rebuilt on a shared core of styles.",
    changes: [
      { type: "changed", text: "Every component reads its styles from the core package." },
      { type: "removed", text: "The size prop's xs step. Use sm." },
      { text: "Thanks to everyone who tested the betas." },
    ],
  },
];

const meta: Meta<typeof Changelog> = {
  title: "Components/Blocks/Changelog",
  component: Changelog,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A product's releases, newest first, each with its version, date and changes.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["rail", "list"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Changelog>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "rail",
    groupChanges: true,
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Releases",
    title: "Changelog",
    description: "What shipped, and when.",
    releases,
  },
};

/**
 * From md the version, badge and date sit in a column that stays in view while
 * the release scrolls, beside a line with a dot per release. Changes are
 * grouped by kind.
 */
export const Default: Story = {
  render: () => (
    <Changelog
      data-testid="changelog-rail"
      eyebrow="Releases"
      title="Changelog"
      description="What shipped, and when."
      releases={releases}
    />
  ),
};

/** One release under another, the version and date on a heading line, on a subtle band. */
export const List: Story = {
  render: () => (
    <Changelog
      data-testid="changelog-list"
      variant="list"
      align="center"
      tone="subtle"
      title="Changelog"
      releases={releases.slice(0, 3)}
    />
  ),
};

/** The caller's order kept, a Tag on each line, with the kinds renamed. */
export const Ungrouped: Story = {
  render: () => (
    <Changelog
      data-testid="changelog-ungrouped"
      variant="list"
      groupChanges={false}
      changeLabels={{ added: "New", changed: "Improved" }}
      title="Changelog"
      releases={[releases[0]!, releases[3]!]}
    />
  ),
};

/** Longer prose under a release's summary, the caller's own Prose block, and a footer, on an inverse band. */
export const WithContent: Story = {
  render: () => (
    <Changelog
      data-testid="changelog-content"
      tone="inverse"
      title="Changelog"
      releases={[
        {
          ...releases[3]!,
          content: (
            <Prose>
              <h4>Moving from 2.x</h4>
              <p>
                Import the core stylesheet once, before your own. Every component then reads its
                styles from it, and the per-component imports can go.
              </p>
            </Prose>
          ),
        },
        releases[2]!,
      ]}
      footer={
        <Button intent="link" href="#older">
          Releases before 3.0
        </Button>
      }
    />
  ),
};
