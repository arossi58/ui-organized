import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { FeatureTabs, type FeatureTabsItem } from "@ui-organized/react-blocks";

/** A drawn screen, so the stories need no image file and render the same everywhere. */
const screen = (shapes: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" rx="16" fill="#eceef1"/><rect x="32" y="32" width="200" height="20" rx="6" fill="#c6cbd3"/>${shapes}</svg>`,
  );

const CHART = screen(
  `<polyline points="48,330 160,260 270,280 390,180 500,200 592,110" fill="none" stroke="#8a93a1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
);
const LIST = screen(
  [0, 1, 2, 3]
    .map(
      (i) =>
        `<rect x="32" y="${88 + i * 72}" width="576" height="52" rx="8" fill="#ffffff"/><circle cx="64" cy="${114 + i * 72}" r="12" fill="#c6cbd3"/><rect x="92" y="${106 + i * 72}" width="${220 - i * 30}" height="16" rx="6" fill="#c6cbd3"/>`,
    )
    .join(""),
);
const GRID = screen(
  [0, 1, 2, 3, 4, 5]
    .map(
      (i) =>
        `<rect x="${32 + (i % 3) * 196}" y="${88 + Math.floor(i / 3) * 148}" width="180" height="128" rx="10" fill="#ffffff"/><rect x="${48 + (i % 3) * 196}" y="${104 + Math.floor(i / 3) * 148}" width="80" height="12" rx="4" fill="#c6cbd3"/>`,
    )
    .join(""),
);

const media = (src: string, alt: string) => <img src={src} alt={alt} width={640} height={400} />;

const FEATURES: FeatureTabsItem[] = [
  {
    id: "reports",
    label: "Reports",
    icon: "file",
    title: "Numbers you can act on",
    description:
      "Revenue, refunds and payouts by day, week or month, each compared with the period before.",
    action: { label: "See a sample report", href: "#reports" },
    media: media(CHART, "A chart of revenue rising over a month"),
  },
  {
    id: "tasks",
    label: "Tasks",
    icon: "list",
    title: "Everything that needs doing, in one list",
    description: "Assign a task, set a date, and get a nudge the day before it is due.",
    action: { label: "How tasks work", href: "#tasks" },
    media: media(LIST, "A list of four tasks, each with an owner"),
  },
  {
    id: "files",
    label: "Files",
    icon: "folder-open",
    title: "Every file where you expect it",
    description: "Drop files into a project and find them again by name, date or owner.",
    action: { label: "Browse the file view", href: "#files" },
    media: media(GRID, "A grid of six files"),
  },
];

const MORE: FeatureTabsItem[] = [
  ...FEATURES,
  {
    id: "alerts",
    label: "Alerts",
    title: "Hear about it first",
    description: "A message when a number moves past a line you set.",
    media: media(CHART, "A chart crossing an alert line"),
  },
  {
    id: "roles",
    label: "Roles",
    title: "The right access for everyone",
    description: "Read-only seats for some, full access for the people who run things.",
    media: media(LIST, "A list of people and their roles"),
  },
  {
    id: "exports",
    label: "Exports",
    title: "Your data, your way",
    description: "A CSV in your inbox every morning, in the columns you choose.",
    media: media(GRID, "A grid of exported files"),
  },
];

const meta: Meta<typeof FeatureTabs> = {
  title: "Components/Blocks/FeatureTabs",
  component: FeatureTabs,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A product's features one at a time, in tabs or an accordion beside a picture.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["tabs", "accordion"] },
    mediaPosition: { control: "inline-radio", options: ["end", "start"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof FeatureTabs>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "tabs",
    mediaPosition: "end",
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Features",
    title: "One place for the whole team",
    description: "Reports, tasks and files, side by side.",
    items: FEATURES,
  },
};

/** A row of tabs over one panel at a time: the text beside its picture, from 45rem. */
export const Default: Story = {
  render: () => (
    <FeatureTabs
      data-testid="feature-tabs"
      eyebrow="Features"
      title="One place for the whole team"
      description="Reports, tasks and files, side by side."
      items={FEATURES}
    />
  ),
};

/** The heading and tabs centred on a subtle band, each picture before its text. */
export const MediaStart: Story = {
  render: () => (
    <FeatureTabs
      data-testid="feature-tabs-start"
      tone="subtle"
      align="center"
      mediaPosition="start"
      title="See how it fits together"
      items={FEATURES}
      defaultValue="tasks"
    />
  ),
};

/**
 * The features in an accordion beside the open one's picture. One is always
 * open. Below 45rem, each picture moves into its own panel.
 */
export const Accordion: Story = {
  render: () => (
    <FeatureTabs
      data-testid="feature-tabs-accordion"
      variant="accordion"
      eyebrow="Features"
      title="One place for the whole team"
      description="Reports, tasks and files, side by side."
      actions={<Button intent="secondary">Take the tour</Button>}
      items={FEATURES}
    />
  ),
};

/** An inverse band: the accordion, its links and the tabs' rule follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <FeatureTabs
      data-testid="feature-tabs-inverse"
      tone="inverse"
      variant="accordion"
      mediaPosition="start"
      title="Built for the whole team"
      items={FEATURES}
      defaultValue="files"
    />
  ),
};

/** Six tabs in a narrow section. On a screen too narrow for the row, it scrolls rather than wrapping. */
export const ManyTabs: Story = {
  render: () => (
    <FeatureTabs
      data-testid="feature-tabs-many"
      width="sm"
      title="Everything in one place"
      items={MORE}
    />
  ),
};
