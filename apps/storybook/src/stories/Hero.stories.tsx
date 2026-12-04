import type { Meta, StoryObj } from "@storybook/react-vite";
import { AvatarGroup, Button, TagGroup } from "@ui-organized/react";
import { Hero } from "@ui-organized/react-blocks";

/** A drawn product screen, so the stories need no image file and render the same everywhere. */
const SCREEN =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#eceef1"/><rect x="0" y="0" width="280" height="900" fill="#dfe2e7"/><rect x="48" y="56" width="140" height="22" rx="6" fill="#b8bec8"/><rect x="48" y="140" width="180" height="14" rx="6" fill="#c6cbd3"/><rect x="48" y="182" width="160" height="14" rx="6" fill="#c6cbd3"/><rect x="48" y="224" width="170" height="14" rx="6" fill="#c6cbd3"/><rect x="344" y="56" width="360" height="30" rx="8" fill="#b8bec8"/><rect x="344" y="136" width="388" height="160" rx="16" fill="#ffffff"/><rect x="764" y="136" width="388" height="160" rx="16" fill="#ffffff"/><rect x="1184" y="136" width="368" height="160" rx="16" fill="#ffffff"/><rect x="344" y="328" width="1208" height="524" rx="16" fill="#ffffff"/><polyline points="400,780 560,700 720,724 880,600 1040,640 1200,520 1480,460" fill="none" stroke="#8a93a1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  );

function Screen() {
  return (
    <img
      src={SCREEN}
      alt="The orders dashboard: three totals over a chart of revenue by month"
      width={1600}
      height={900}
      style={{ borderRadius: 12 }}
    />
  );
}

const TEAM = [
  { name: "Ada Park" },
  { name: "Sam Ortiz" },
  { name: "Lee Chen" },
  { name: "Mo Diaz" },
];

function Proof() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <AvatarGroup items={TEAM} size="sm" label="Some of the teams using it" />
      <span className="text-default-body-small">Used by 2,000 teams</span>
    </div>
  );
}

const actions = (
  <>
    <Button size="lg">Start free trial</Button>
    <Button size="lg" intent="secondary">
      See a demo
    </Button>
  </>
);

const meta: Meta<typeof Hero> = {
  title: "Components/Blocks/Hero",
  component: Hero,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The top of a page: its title, with a badge, a sentence or two, the main actions and a picture of the product. The title steps up a size as the section widens. Centred, the media sits under the text; aligned to the start, it moves beside the text once the section is 45rem wide.",
      },
    },
  },
  argTypes: {
    align: { control: "inline-radio", options: ["center", "start"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Hero>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    align: "center",
    tone: "default",
    padding: "lg",
    width: "lg",
    title: "Every order, refund and payout in one place",
    description: "Live totals and a full history, with nothing to refresh and nothing to export.",
  },
  render: (args) => (
    <Hero
      {...args}
      badge={<TagGroup tag="New">Scheduled exports</TagGroup>}
      actions={actions}
      media={<Screen />}
    >
      <Proof />
    </Hero>
  ),
};

/** Centred, with the product under the text. */
export const Default: Story = {
  render: () => (
    <Hero
      data-testid="hero-center"
      badge={<TagGroup tag="New">Scheduled exports</TagGroup>}
      title="Every order, refund and payout in one place"
      description="Live totals and a full history, with nothing to refresh and nothing to export."
      actions={actions}
      media={<Screen />}
    >
      <Proof />
    </Hero>
  ),
};

/**
 * The text at the start edge and the product beside it on a wide section. The
 * title steps against its own column, so it stays a size smaller than a
 * centred one.
 */
export const AlignStart: Story = {
  render: () => (
    <Hero
      data-testid="hero-start"
      align="start"
      badge={<TagGroup tag="v6.2">Blocks are here</TagGroup>}
      title="Ship the page, not the layout"
      description="Sections that follow your theme, built from the components you already use."
      actions={actions}
      media={<Screen />}
    />
  ),
};

/** No media: a title and actions alone, for a page whose product is the text. */
export const TextOnly: Story = {
  render: () => (
    <Hero
      data-testid="hero-text"
      width="md"
      title="Read the changelog"
      description="Every release, what it changed and how to upgrade."
      actions={<Button size="lg">Subscribe to releases</Button>}
    />
  ),
};

/** An inverse band: the badge, the buttons and the avatars follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Hero
      data-testid="hero-inverse"
      tone="inverse"
      badge={<TagGroup tag="New">Scheduled exports</TagGroup>}
      title="Every order, refund and payout in one place"
      description="Live totals and a full history, with nothing to refresh and nothing to export."
      actions={actions}
    >
      <Proof />
    </Hero>
  ),
};
