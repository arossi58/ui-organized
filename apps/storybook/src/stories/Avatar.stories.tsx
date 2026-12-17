import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "@ui-organized/react";

const PHOTO =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=128&h=128&fit=crop&crop=faces";

const meta: Meta<typeof Avatar> = {
  title: "Components/Data Display/Avatar",
  component: Avatar,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Represents a user with an image or initials. ",
      },
    },
  },
  argTypes: {
    size: { control: "select", options: ["xs", "sm", "md", "lg", "xl"] },
    shape: { control: "select", options: ["circle", "rounded", "square"] },
  },
};

export default meta;
type Story = StoryObj<typeof Avatar>;

export const Inspect: Story = {
  tags: ["dev"],
  args: { src: PHOTO, name: "Vinny Rossi", size: "md", shape: "circle" },
};

export const Initials: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <Avatar name="Vinny Rossi" />
      <Avatar name="Tony Soprano" />
      <Avatar name="Silvio" />
    </div>
  ),
};

export const IconFallback: Story = {
  render: () => <Avatar size="lg" />,
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <Avatar key={size} name="Vinny Rossi" size={size} />
      ))}
    </div>
  ),
};

export const Shapes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      {(["circle", "rounded", "square"] as const).map((shape) => (
        <Avatar key={shape} src={PHOTO} name="Vinny Rossi" size="lg" shape={shape} />
      ))}
    </div>
  ),
};

/** A presence dot, a verified badge, or both (the badge moves to the top corner). */
export const StatusAndVerified: Story = {
  parameters: {
    docs: {
      source: {
        code: `
<Avatar name="Vinny Rossi" status="online" />
<Avatar name="Tony Soprano" status="away" />
<Avatar name="Carmela Soprano" status="busy" />
<Avatar name="Paulie Gualtieri" status="offline" />
<Avatar name="Christopher Moltisanti" verified />
<Avatar name="Meadow Soprano" size="lg" status="online" verified />
`.trim(),
      },
    },
  },
  render: () => (
    <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
      <Avatar name="Vinny Rossi" status="online" />
      <Avatar name="Tony Soprano" status="away" />
      <Avatar name="Carmela Soprano" status="busy" />
      <Avatar name="Paulie Gualtieri" status="offline" />
      <Avatar name="Christopher Moltisanti" verified />
      <Avatar name="Meadow Soprano" size="lg" status="online" verified />
      <Avatar name="Rosalie Aprile" size="xl" shape="rounded" status="online" />
    </div>
  ),
};

