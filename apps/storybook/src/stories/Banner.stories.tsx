import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Banner } from "@ui-organized/react-blocks";

const HOUR = 60 * 60 * 1000;

/**
 * An end two days, six and a half hours and thirty seconds from when the story
 * renders. The countdowns show days, hours and minutes, which hold still for
 * the half minute before the minutes tick, so every capture reads 02:06:30.
 */
function useEnd() {
  const [end] = useState(() => Date.now() + 54.5 * HOUR + 30_000);
  return end;
}

/** A frame the width of a small window, for the banners that aren't full-width strips. */
const frame = { padding: "var(--spacing-space-08)", maxInlineSize: 960 };

const meta: Meta<typeof Banner> = {
  title: "Components/Blocks/Banner",
  component: Banner,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A short announcement, in a strip across the page, floating over it, or in a card.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["bar", "floating", "card"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none", "brand"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Banner>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "bar",
    tone: "default",
    title: "New:",
    message: "Charts now ship in every library.",
    icon: "info",
    action: { label: "See what's new", href: "#whats-new" },
    dismissible: true,
  },
};

/** A strip across the top of the page, centred, with a link and a button that dismisses it. */
export const Default: Story = {
  render: () => (
    <Banner
      data-testid="banner-bar"
      title="New:"
      message="Charts now ship in every library."
      action={{ label: "See what's new", href: "#whats-new" }}
      dismissible
    />
  ),
};

/** On the brand fill, counting down to the end of an offer, the link and timer in its label colour. */
export const Countdown: Story = {
  render: function Render() {
    const end = useEnd();
    const [ended, setEnded] = useState(false);
    return (
      <Banner
        data-testid="banner-countdown"
        tone="brand"
        icon="clock"
        message={ended ? "Early access has closed." : "Early access closes in"}
        countdown={ended ? undefined : { to: end, parts: ["days", "hours", "minutes"] }}
        onCountdownComplete={() => setEnded(true)}
        action={ended ? undefined : { label: "Join now", href: "#join" }}
        dismissible
      />
    );
  },
};

/**
 * Raised off the page with a border and a shadow. It positions nothing itself:
 * fixing it to the foot of the window is the page's CSS.
 */
export const Floating: Story = {
  render: () => (
    <div style={frame}>
      <Banner
        data-testid="banner-floating"
        variant="floating"
        icon="info"
        message="We saved your theme. Export it from the Theme Builder whenever you're ready."
        action={{ label: "Open Theme Builder", href: "#builder" }}
        dismissible
      />
    </div>
  ),
};

/** Between sections, in a panel: a heading over the message, the countdown and a link beside them from md. */
export const Card: Story = {
  render: function Render() {
    const end = useEnd();
    return (
      <div style={{ paddingBlock: "var(--spacing-space-08)" }}>
        <Banner
          data-testid="banner-card"
          variant="card"
          tone="subtle"
          width="md"
          icon="calendar"
          title="Office hours this week"
          message="Bring a component question and leave with an answer. Seats are limited."
          countdown={{ to: end, parts: ["days", "hours", "minutes"] }}
          action={{ label: "Save a seat", href: "#seat" }}
        />
      </div>
    );
  },
};

/** Every tone, as bars: the page's surface, its secondary, the other mode's, none, and the brand fill. */
export const Tones: Story = {
  render: () => (
    <div data-testid="banner-tones">
      {(["default", "subtle", "inverse", "none", "brand"] as const).map((tone) => (
        <Banner
          key={tone}
          tone={tone}
          aria-label={`Announcement, ${tone}`}
          icon="info"
          title="New:"
          message="Charts now ship in every library."
          action={{ label: "See what's new", href: "#whats-new" }}
          dismissible
        />
      ))}
    </div>
  ),
};
