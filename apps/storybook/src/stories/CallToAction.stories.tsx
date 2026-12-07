import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, Input } from "@ui-organized/react";
import { CallToAction } from "@ui-organized/react-blocks";

/** A drawn product screen, so the stories need no image file and render the same everywhere. */
const SCREEN =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 600"><rect width="1600" height="600" fill="#eceef1"/><rect x="0" y="0" width="280" height="600" fill="#dfe2e7"/><rect x="48" y="56" width="140" height="22" rx="6" fill="#b8bec8"/><rect x="48" y="140" width="180" height="14" rx="6" fill="#c6cbd3"/><rect x="48" y="182" width="160" height="14" rx="6" fill="#c6cbd3"/><rect x="344" y="56" width="360" height="30" rx="8" fill="#b8bec8"/><rect x="344" y="136" width="388" height="160" rx="16" fill="#ffffff"/><rect x="764" y="136" width="388" height="160" rx="16" fill="#ffffff"/><rect x="1184" y="136" width="368" height="160" rx="16" fill="#ffffff"/><rect x="344" y="328" width="1208" height="224" rx="16" fill="#ffffff"/></svg>`,
  );

const actions = (
  <>
    <Button size="lg">Start for free</Button>
    <Button size="lg" intent="secondary">
      Talk to us
    </Button>
  </>
);

/** The newsletter recipe: an email Input and a submit Button in a form, the Button wrapping under the Input when the column is narrow. */
const newsletter = (
  <form
    aria-label="Newsletter"
    onSubmit={(event) => event.preventDefault()}
    style={{
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-start",
      gap: "var(--spacing-space-03)",
    }}
  >
    <div style={{ flex: "1 1 12rem", minInlineSize: 0 }}>
      <Input aria-label="Email address" type="email" placeholder="you@example.com" />
    </div>
    <Button type="submit">Subscribe</Button>
  </form>
);

const meta: Meta<typeof CallToAction> = {
  title: "Components/Blocks/CallToAction",
  component: CallToAction,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A band that asks the reader to do one thing: a heading, and the actions or the form that do it, usually the last section before the footer. Centred, the actions sit under the heading; aligned to the start, they move beside it once the section is 45rem wide. `card` sets it all in a tinted, rounded panel on the section.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["plain", "card"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof CallToAction>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "plain",
    align: "center",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Get started",
    title: "Start building today",
    description: "Free for your first project, with no card to enter.",
    actions,
  },
};

/** A centred heading over a primary and a secondary action. */
export const Default: Story = {
  render: () => (
    <CallToAction
      data-testid="cta-center"
      eyebrow="Get started"
      title="Start building today"
      description="Free for your first project, with no card to enter."
      actions={actions}
    />
  ),
};

/** An inverse band with a form beside the heading, which moves under it on a narrow page. */
export const Newsletter: Story = {
  render: () => (
    <CallToAction
      data-testid="cta-newsletter"
      tone="inverse"
      align="start"
      title="Notes, once a month"
      description="Release notes and a guide or two. One email a month, and one click to leave."
      form={newsletter}
    />
  ),
};

/** The content in a panel on the section, with the actions at the end of the row. */
export const Card: Story = {
  render: () => (
    <CallToAction
      data-testid="cta-card"
      variant="card"
      align="start"
      title="Questions before you start?"
      description="Book half an hour with the team, or read how other teams set up."
      actions={
        <>
          <Button intent="secondary">Read the guides</Button>
          <Button>Book a call</Button>
        </>
      }
    />
  ),
};

/** A centred panel with a picture of the product under the actions. */
export const Media: Story = {
  render: () => (
    <CallToAction
      data-testid="cta-media"
      variant="card"
      tone="subtle"
      title="Everything in one place"
      description="Bring your plans, budgets and reports together in an afternoon."
      actions={actions}
      media={
        <img
          src={SCREEN}
          alt="The dashboard: three totals over a list of this week's work"
          width={1600}
          height={600}
          style={{ borderRadius: 12 }}
        />
      }
    />
  ),
};
