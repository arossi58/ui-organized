import type { Meta, StoryObj } from "@storybook/react-vite";
import { Timeline, type TimelineItem } from "@ui-organized/react-blocks";

/** A made-up product's history, so the stories date nothing real. */
const items: TimelineItem[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "The first release",
    description: "Twelve components, one theme, and a page of tokens.",
    icon: "star",
  },
  {
    date: "October 2022",
    dateTime: "2022-10",
    title: "Dark mode",
    description: "Every colour got a second value, and every component took it.",
  },
  {
    date: "June 2023",
    dateTime: "2023-06",
    title: "A second library",
    description: "The same components, rebuilt on a shared core of styles.",
    icon: "users",
  },
  {
    date: "February 2024",
    dateTime: "2024-02",
    title: "Theme Builder",
    description: "Pick a brand colour and a type scale, then export the theme.",
  },
  {
    date: "September 2025",
    dateTime: "2025-09",
    title: "Four libraries",
    description: "One core, four frameworks, and a test that their markup matches.",
    icon: "check",
  },
  {
    date: "Today",
    title: "Blocks",
    description: "Whole sections of a page, built from the same parts.",
  },
];

/**
 * A drawn screenshot of a made-up app, in the theme's colours, so the media
 * story needs no image file and renders the same every time.
 */
function Screenshot({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 320 160"
      width="100%"
      role="img"
      aria-label={label}
      style={{ display: "block", maxInlineSize: 320 }}
    >
      <rect width="320" height="160" rx="12" fill="var(--color-surface-secondary)" />
      <rect x="16" y="16" width="88" height="128" rx="8" fill="var(--color-surface-primary)" />
      <rect x="116" y="16" width="188" height="24" rx="6" fill="var(--color-surface-primary)" />
      <rect x="116" y="52" width="188" height="92" rx="8" fill="var(--color-surface-primary)" />
      <rect
        x="128"
        y="64"
        width="72"
        height="8"
        rx="4"
        fill="var(--color-interactive-primary-default)"
      />
    </svg>
  );
}

const meta: Meta<typeof Timeline> = {
  title: "Components/Blocks/Timeline",
  component: Timeline,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "What happened when: dated entries along a line, down the page or across it.",
      },
    },
  },
  argTypes: {
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Timeline>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    orientation: "vertical",
    alternate: false,
    reveal: false,
    align: "start",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "History",
    title: "How we got here",
    description: "Four years, from twelve components to four libraries.",
    items,
  },
};

/** Down the column, an icon on the line where an entry has one and a dot where it doesn't. */
export const Default: Story = {
  render: () => (
    <Timeline
      data-testid="timeline-default"
      eyebrow="History"
      title="How we got here"
      description="Four years, from twelve components to four libraries."
      items={items}
    />
  ),
};

/** The line down the centre from md, the entries taking turns either side, on a subtle band. */
export const Alternate: Story = {
  render: () => (
    <Timeline
      data-testid="timeline-alternate"
      alternate
      align="center"
      tone="subtle"
      title="How we got here"
      items={items}
    />
  ),
};

/** Across the column from md, scrolling sideways when the entries don't fit, and down it narrower. */
export const Horizontal: Story = {
  render: () => (
    <Timeline
      data-testid="timeline-horizontal"
      orientation="horizontal"
      title="The road so far"
      items={items}
    />
  ),
};

/** An image under an entry's description, on an inverse band. */
export const WithMedia: Story = {
  render: () => (
    <Timeline
      data-testid="timeline-media"
      tone="inverse"
      title="Release notes"
      headingLevel={2}
      items={[
        {
          ...items[3]!,
          media: <Screenshot label="Theme Builder, with a brand colour picked" />,
        },
        items[4]!,
        { ...items[5]!, dateTime: undefined },
      ]}
    />
  ),
};

/**
 * Each entry fades up into place as it scrolls into view; those already on
 * screen show at once. A reader who prefers reduced motion sees them all.
 */
export const Reveal: Story = {
  render: () => (
    <Timeline
      data-testid="timeline-reveal"
      reveal
      alternate
      align="center"
      title="How we got here"
      items={items}
    />
  ),
};
