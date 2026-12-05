import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, Bubble, Marker, Message } from "@ui-organized/react";

const meta: Meta<typeof Marker> = {
  title: "Components/Chat/Marker",
  component: Marker,
  tags: ["!dev"],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "A line in a conversation that isn't a message: a date that splits the log, an event such as a status change, or a state such as someone typing. `pending` shimmers the text while the state lasts.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["default", "border", "separator"] },
    align: { control: "inline-radio", options: ["start", "center", "end"] },
  },
};

export default meta;
type Story = StoryObj<typeof Marker>;

const COLUMN = { display: "flex", flexDirection: "column", gap: 16, maxWidth: 480 } as const;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "default",
    align: "center",
    pending: false,
    live: false,
    children: "Riley set the status to Pending",
  },
  render: (args) => (
    <div style={COLUMN}>
      <Marker {...args} />
    </div>
  ),
};

/** `default` for an event, `border` for one that closes a stretch of the log, `separator` for a date. */
export const Variants: Story = {
  render: () => (
    <div style={COLUMN}>
      <Marker variant="separator">Today</Marker>
      <Marker>Riley set the status to Pending</Marker>
      <Marker variant="border" icon="check">
        Conversation closed
      </Marker>
    </div>
  ),
};

/** The other party's state, on their side, while it lasts. */
export const Typing: Story = {
  render: () => (
    <div style={COLUMN}>
      <Message avatar={<Avatar name="Jordan Lee" size="sm" />}>
        <Bubble>Let me check that for you.</Bubble>
      </Message>
      <Marker align="start" pending>
        Jordan is typing
      </Marker>
    </div>
  ),
};

/**
 * Outside a log, `live` announces the text as it changes. An assistant's
 * progress reads as one line that updates, not a new line for every step.
 */
export const Live: Story = {
  render: () => (
    <div style={COLUMN}>
      <Marker align="start" icon="search" live pending>
        Searching the order history
      </Marker>
    </div>
  ),
};

/** A day's messages under a separator, with an event between them. */
export const InALog: Story = {
  render: () => (
    <div style={COLUMN} role="log" aria-label="Conversation">
      <Marker variant="separator">Yesterday</Marker>
      <Message align="end" footer="Read">
        <Bubble variant="brand">Can I change the delivery address?</Bubble>
      </Message>
      <Marker variant="separator">Today</Marker>
      <Marker>Riley joined the conversation</Marker>
      <Message avatar={<Avatar name="Riley Park" size="sm" />} header="Riley, 09:12">
        <Bubble>Yes, until it ships. I&apos;ve updated it for you.</Bubble>
      </Message>
    </div>
  ),
};
